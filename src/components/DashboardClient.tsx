"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ClipboardEdit,
  ExternalLink,
  FolderOpen,
  LayoutDashboard,
  LineChart,
  Loader2,
  Menu,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  createWeek,
  fetchProjects,
  fetchWeekDetail,
  fetchWeeks,
  isAppsScriptConfigured,
  saveReport,
  sortWeeks,
  suggestNextWeekName,
} from "@/lib/apps-script";
import { formatDateID } from "@/lib/format";
import { ProjectOverview } from "@/components/ProjectOverview";
import {
  DRIVE_FOLDER_URL,
  INTERNAL_PIN_STORAGE_KEY,
} from "@/lib/constants";
import { PinLockScreen } from "@/components/PinLockScreen";
import { Sidebar, type ViewMode } from "@/components/Sidebar";
import { ProjectCardsGrid } from "@/components/ProjectCardsGrid";
import { SCurveChart } from "@/components/SCurveChart";
import { ReportForm } from "@/components/ReportForm";
import { PhotoSection } from "@/components/PhotoSection";
import { CreateWeekModal } from "@/components/CreateWeekModal";
import { Toast, type ToastMessage, type ToastVariant } from "@/components/Toast";
import type {
  ProjectItem,
  WeekPhoto,
  WeekSummary,
  WeeklyReport,
} from "@/types/project";

type AuthState = "loading" | "locked" | "unlocked";

const pinListeners = new Set<() => void>();

function subscribePinState(callback: () => void) {
  pinListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === INTERNAL_PIN_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    pinListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getPinSnapshot(): AuthState {
  try {
    return window.localStorage.getItem(INTERNAL_PIN_STORAGE_KEY) === "1"
      ? "unlocked"
      : "locked";
  } catch {
    return "locked";
  }
}

function getPinServerSnapshot(): AuthState {
  return "loading";
}

function setPinUnlocked(unlocked: boolean) {
  try {
    if (unlocked) {
      window.localStorage.setItem(INTERNAL_PIN_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(INTERNAL_PIN_STORAGE_KEY);
    }
  } catch {
    // Abaikan jika storage diblokir
  }
  pinListeners.forEach((listener) => listener());
}

export function DashboardClient() {
  const authState = useSyncExternalStore(
    subscribePinState,
    getPinSnapshot,
    getPinServerSnapshot
  );

  if (authState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-neutral-300" />
      </div>
    );
  }

  if (authState === "locked") {
    return <PinLockScreen onUnlock={() => setPinUnlocked(true)} />;
  }

  return <UnlockedDashboard />;
}

async function fetchAllProjectWeeks(
  projects: ProjectItem[]
): Promise<Record<string, WeekSummary[]>> {
  const entries = await Promise.all(
    projects.map(async (project) => {
      try {
        const list = await fetchWeeks(project.id);
        return [project.id, list] as const;
      } catch {
        return [project.id, [] as WeekSummary[]] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}

async function fetchProjectLatestPhotos(
  projects: ProjectItem[],
  weeksByProject: Record<string, WeekSummary[]>,
  maxWeeksPerProject = 14
): Promise<Record<string, WeekPhoto[]>> {
  const targets: string[] = [];
  for (const project of projects) {
    const projectWeeks = weeksByProject[project.id] ?? [];
    for (const week of projectWeeks.slice(-maxWeeksPerProject)) {
      targets.push(week.id);
    }
  }

  const entries = await Promise.all(
    targets.map(async (weekId) => {
      try {
        const detail = await fetchWeekDetail(weekId);
        return [weekId, detail.photos] as const;
      } catch {
        return [weekId, [] as WeekPhoto[]] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}

type ProjectTab = "summary" | "input" | "schedule";

function UnlockedDashboard() {
  const configured = isAppsScriptConfigured();

  const [viewMode, setViewMode] = useState<ViewMode>("overview");
  const [projectTab, setProjectTab] = useState<ProjectTab>("summary");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [weeksByProject, setWeeksByProject] = useState<
    Record<string, WeekSummary[]>
  >({});
  const [photosByWeek, setPhotosByWeek] = useState<Record<string, WeekPhoto[]>>(
    {}
  );
  const [isLoadingOverviewPhotos, setIsLoadingOverviewPhotos] = useState(false);
  const [isLoadingAllWeekPhotos, setIsLoadingAllWeekPhotos] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedWeekId, setSelectedWeekId] = useState<string>("");

  const [activeReport, setActiveReport] = useState<WeeklyReport | null>(null);
  const [photos, setPhotos] = useState<WeekPhoto[]>([]);

  const [isLoadingProjects, setIsLoadingProjects] = useState(configured);
  const [isLoadingWeeks, setIsLoadingWeeks] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [isCreatingWeek, setIsCreatingWeek] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createDefaultName, setCreateDefaultName] = useState("Minggu 1");
  const [loadError, setLoadError] = useState<string>("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastIdRef = useRef(0);
  const weeksReqRef = useRef(0);
  const detailReqRef = useRef(0);

  const notify = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, variant, title, description });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const weeks = useMemo(
    () => (selectedProjectId ? weeksByProject[selectedProjectId] ?? [] : []),
    [weeksByProject, selectedProjectId]
  );

  const selectedWeek = useMemo(
    () => weeks.find((w) => w.id === selectedWeekId) ?? null,
    [weeks, selectedWeekId]
  );

  const loadWeekDetail = useCallback(
    async (
      projectId: string,
      folderId: string,
      fallbackReport: WeeklyReport | null = null
    ) => {
      if (!folderId || !configured) return;
      const reqId = ++detailReqRef.current;
      setIsLoadingDetail(true);
      setActiveReport(fallbackReport);
      setPhotos(photosByWeek[folderId] ?? []);

      try {
        const detail = await fetchWeekDetail(folderId);
        if (detailReqRef.current !== reqId) return;

        setActiveReport(detail.report ?? fallbackReport);
        setPhotos(detail.photos);
        setPhotosByWeek((prev) => ({
          ...prev,
          [folderId]: detail.photos,
        }));

        if (detail.report) {
          setWeeksByProject((prev) => ({
            ...prev,
            [projectId]: (prev[projectId] ?? []).map((w) =>
              w.id === folderId ? { ...w, report: detail.report } : w
            ),
          }));
        }
      } catch (err) {
        if (detailReqRef.current !== reqId) return;
        notify(
          "error",
          "Gagal memuat detail minggu",
          err instanceof Error
            ? err.message
            : "Periksa koneksi atau izin Google Apps Script."
        );
      } finally {
        if (detailReqRef.current === reqId) {
          setIsLoadingDetail(false);
        }
      }
    },
    [configured, notify, photosByWeek]
  );

  const loadWeeksForProject = useCallback(
    async (projectId: string, preferredWeekId?: string) => {
      if (!projectId || !configured) return;
      const reqId = ++weeksReqRef.current;
      detailReqRef.current += 1;
      setIsLoadingWeeks(true);
      setSelectedWeekId("");
      setActiveReport(null);
      setPhotos([]);
      setLoadError("");

      try {
        const list = await fetchWeeks(projectId);
        if (weeksReqRef.current !== reqId) return;

        setWeeksByProject((prev) => ({ ...prev, [projectId]: list }));

        if (list.length === 0) return;

        const target =
          (preferredWeekId && list.find((w) => w.id === preferredWeekId)) ||
          list[list.length - 1];

        setSelectedWeekId(target.id);
        await loadWeekDetail(projectId, target.id, target.report);
      } catch (err) {
        if (weeksReqRef.current !== reqId) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar minggu proyek."
        );
      } finally {
        if (weeksReqRef.current === reqId) {
          setIsLoadingWeeks(false);
        }
      }
    },
    [configured, loadWeekDetail]
  );

  const refreshAll = useCallback(async () => {
    if (!configured) return;
    setIsRefreshing(true);
    setLoadError("");

    try {
      const list = await fetchProjects();
      setProjects(list);

      if (list.length === 0) {
        setWeeksByProject({});
        setSelectedProjectId("");
        setSelectedWeekId("");
        setActiveReport(null);
        setPhotos([]);
        return;
      }

      const allWeeks = await fetchAllProjectWeeks(list);
      setWeeksByProject(allWeeks);

      setIsLoadingOverviewPhotos(true);
      void fetchProjectLatestPhotos(list, allWeeks)
        .then((fetched) => {
          setPhotosByWeek((prev) => ({ ...prev, ...fetched }));
        })
        .finally(() => {
          setIsLoadingOverviewPhotos(false);
        });

      const activeProj =
        list.find((p) => p.id === selectedProjectId) ?? list[0];
      setSelectedProjectId(activeProj.id);

      if (viewMode === "project") {
        const projectWeeks = allWeeks[activeProj.id] ?? [];
        if (projectWeeks.length === 0) {
          setSelectedWeekId("");
          setActiveReport(null);
          setPhotos([]);
        } else {
          const target =
            (selectedWeekId &&
              projectWeeks.find((w) => w.id === selectedWeekId)) ||
            projectWeeks[projectWeeks.length - 1];
          setSelectedWeekId(target.id);
          await loadWeekDetail(activeProj.id, target.id, target.report);
        }
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke Google Apps Script."
      );
    } finally {
      setIsRefreshing(false);
      setIsLoadingProjects(false);
    }
  }, [configured, viewMode, selectedProjectId, selectedWeekId, loadWeekDetail]);

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;

    const init = async () => {
      try {
        const list = await fetchProjects();
        if (cancelled) return;
        setProjects(list);

        if (list.length === 0) {
          setIsLoadingProjects(false);
          return;
        }

        const allWeeks = await fetchAllProjectWeeks(list);
        if (cancelled) return;

        setWeeksByProject(allWeeks);
        setSelectedProjectId(list[0].id);
        setIsLoadingProjects(false);

        setIsLoadingOverviewPhotos(true);
        const fetchedPhotos = await fetchProjectLatestPhotos(list, allWeeks);
        if (cancelled) return;
        setPhotosByWeek((prev) => ({ ...prev, ...fetchedPhotos }));
        setIsLoadingOverviewPhotos(false);
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Tidak dapat terhubung ke Google Apps Script."
        );
        setIsLoadingProjects(false);
        setIsLoadingOverviewPhotos(false);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [configured]);

  const handleSelectOverview = () => {
    setViewMode("overview");
    setLoadError("");
  };

  const handleOpenProject = (projectId: string, preferredWeekId?: string) => {
    setViewMode("project");
    setProjectTab("summary");
    setSelectedProjectId(projectId);
    setLoadError("");

    const cachedWeeks = weeksByProject[projectId];
    if (cachedWeeks) {
      if (cachedWeeks.length === 0) {
        setSelectedWeekId("");
        setActiveReport(null);
        setPhotos([]);
        return;
      }
      const target =
        (preferredWeekId &&
          cachedWeeks.find((w) => w.id === preferredWeekId)) ||
        cachedWeeks[cachedWeeks.length - 1];
      setSelectedWeekId(target.id);
      void loadWeekDetail(projectId, target.id, target.report);
    } else {
      void loadWeeksForProject(projectId, preferredWeekId);
    }
  };

  const handleSelectWeek = (weekId: string) => {
    if (weekId === selectedWeekId || !selectedProjectId) return;
    setSelectedWeekId(weekId);
    const target = weeks.find((w) => w.id === weekId) ?? null;
    void loadWeekDetail(selectedProjectId, weekId, target?.report ?? null);
  };

  const handleOpenCreateWeek = (forcedName?: string) => {
    setCreateDefaultName(forcedName ?? suggestNextWeekName(weeks));
    setCreateModalOpen(true);
  };

  const handleCreateWeek = async (name: string) => {
    if (!selectedProject) return;
    setIsCreatingWeek(true);
    try {
      const res = await createWeek(selectedProject.id, name);
      const createdId = res.week?.id ?? res.id;
      const createdName = res.week?.name ?? res.name ?? name;

      setCreateModalOpen(false);
      notify(
        "success",
        `"${createdName}" berhasil dibuat`,
        `Proyek ${selectedProject.name}`
      );

      if (createdId) {
        const newWeek: WeekSummary = {
          id: createdId,
          name: createdName,
          report: res.week?.report ?? null,
        };
        setWeeksByProject((prev) => {
          const existing = prev[selectedProject.id] ?? [];
          return {
            ...prev,
            [selectedProject.id]: sortWeeks([
              ...existing.filter((w) => w.id !== createdId),
              newWeek,
            ]),
          };
        });
        setSelectedWeekId(createdId);
        await loadWeekDetail(selectedProject.id, createdId, newWeek.report);
      } else {
        await loadWeeksForProject(selectedProject.id);
      }
    } catch (err) {
      notify(
        "error",
        "Gagal membuat minggu baru",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setIsCreatingWeek(false);
    }
  };

  const handleSaveReport = async (report: WeeklyReport) => {
    if (!selectedWeek || !selectedProject) return;
    setIsSavingReport(true);
    try {
      const res = await saveReport(selectedWeek.id, report);
      const saved = res.report ?? report;
      setActiveReport(saved);
      setWeeksByProject((prev) => ({
        ...prev,
        [selectedProject.id]: (prev[selectedProject.id] ?? []).map((w) =>
          w.id === selectedWeek.id ? { ...w, report: saved } : w
        ),
      }));
      notify(
        "success",
        "Progres disimpan",
        `${selectedProject.name} · ${selectedWeek.name}`
      );
    } catch (err) {
      notify(
        "error",
        "Gagal menyimpan progres",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setIsSavingReport(false);
    }
  };

  const handlePhotosUploaded = useCallback(async () => {
    if (!selectedProjectId || !selectedWeekId) return;
    await loadWeekDetail(selectedProjectId, selectedWeekId, activeReport);
  }, [selectedProjectId, selectedWeekId, activeReport, loadWeekDetail]);

  const ensureAllWeekPhotos = useCallback(() => {
    if (!configured || !selectedProjectId) return;
    const projectWeeks = weeksByProject[selectedProjectId] ?? [];
    const missingIds = projectWeeks
      .filter((w) => photosByWeek[w.id] === undefined)
      .map((w) => w.id);

    if (missingIds.length === 0) return;

    setIsLoadingAllWeekPhotos(true);
    void Promise.all(
      missingIds.map(async (weekId) => {
        try {
          const detail = await fetchWeekDetail(weekId);
          return [weekId, detail.photos] as const;
        } catch {
          return [weekId, [] as WeekPhoto[]] as const;
        }
      })
    )
      .then((entries) => {
        setPhotosByWeek((prev) => ({
          ...prev,
          ...Object.fromEntries(entries),
        }));
      })
      .finally(() => {
        setIsLoadingAllWeekPhotos(false);
      });
  }, [configured, selectedProjectId, weeksByProject, photosByWeek]);

  const currentReport = activeReport ?? selectedWeek?.report ?? null;
  const currentDateLabel = formatDateID(currentReport?.updated_at ?? "");
  const totalProjectPhotos = useMemo(() => {
    return weeks.reduce((sum, w) => {
      const list = w.id === selectedWeekId ? photos : photosByWeek[w.id] ?? [];
      return sum + list.length;
    }, 0);
  }, [weeks, selectedWeekId, photos, photosByWeek]);

  return (
    <div className="flex min-h-screen bg-white text-neutral-900">
      {/* Left Sidebar */}
      <Sidebar
        viewMode={viewMode}
        projects={projects}
        weeksByProject={weeksByProject}
        selectedProjectId={selectedProjectId}
        isLoadingProjects={isLoadingProjects}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectOverview={handleSelectOverview}
        onSelectProject={(projectId) => handleOpenProject(projectId)}
      />

      {/* Right Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-neutral-50/40">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur-xs print:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-2.5 sm:min-h-16 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center justify-between gap-3 sm:flex-1 sm:justify-start">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 active:scale-95 lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <div className="min-w-0">
                  <h1 className="truncate text-base font-semibold tracking-tight text-neutral-900 sm:text-lg">
                    {viewMode === "overview"
                      ? "Semua Proyek"
                      : selectedProject?.name ?? "Proyek"}
                  </h1>
                  <p className="truncate text-[11px] text-neutral-400 sm:text-xs">
                    {viewMode === "overview"
                      ? "Pilih proyek untuk melihat capaian, foto, dan Kurva-S"
                      : selectedWeek ? (
                          <>
                            <strong className="font-bold text-neutral-900">
                              {selectedWeek.name}
                            </strong>
                            {currentDateLabel ? ` · ${currentDateLabel}` : ""} ·{" "}
                            {photos.length} foto
                          </>
                        ) : (
                          "Belum ada laporan minggu"
                        )}
                  </p>
                </div>
              </div>

              {/* Mobile Refresh button stays top-right */}
              <button
                type="button"
                onClick={() => void refreshAll()}
                disabled={isRefreshing || !configured}
                title="Muat ulang data"
                aria-label="Muat ulang data"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition-colors hover:border-neutral-300 hover:text-neutral-900 disabled:opacity-40 sm:hidden"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {configured && viewMode === "project" && selectedProjectId && (
                <>
                  <div className="relative min-w-0 flex-1 sm:w-[148px] sm:flex-none">
                    <CalendarDays className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <select
                      value={selectedWeekId}
                      onChange={(e) => handleSelectWeek(e.target.value)}
                      disabled={isLoadingWeeks || weeks.length === 0}
                      aria-label="Pilih minggu"
                      className="rodamas-select h-10 w-full cursor-pointer truncate whitespace-nowrap rounded-xl border border-neutral-200 bg-neutral-50/60 pr-8 pl-8.5 text-sm font-medium text-neutral-900 outline-none transition-colors hover:border-neutral-300 focus:border-neutral-900 focus:bg-white disabled:cursor-not-allowed disabled:text-neutral-400 sm:h-9 sm:rounded-lg sm:bg-white sm:text-xs"
                    >
                      {weeks.length === 0 ? (
                        <option value="">
                          {isLoadingWeeks ? "Memuat..." : "Kosong"}
                        </option>
                      ) : (
                        weeks.map((week) => (
                          <option key={week.id} value={week.id}>
                            {week.name}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenCreateWeek()}
                    disabled={isLoadingWeeks}
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-neutral-900 px-3.5 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-neutral-800 active:scale-[0.98] disabled:opacity-40 sm:h-9 sm:rounded-lg sm:px-3"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Minggu Baru</span>
                  </button>
                </>
              )}

              {/* Desktop Refresh button */}
              <button
                type="button"
                onClick={() => void refreshAll()}
                disabled={isRefreshing || !configured}
                title="Muat ulang data"
                aria-label="Muat ulang data"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-500 transition-colors hover:border-neutral-300 hover:text-neutral-900 disabled:opacity-40 sm:inline-flex"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main
          className={`mx-auto flex w-full flex-1 flex-col gap-4 px-3.5 py-4 sm:gap-5 sm:px-6 sm:py-6 lg:px-8 ${
            viewMode === "project" && projectTab === "schedule"
              ? "max-w-[1440px]"
              : "max-w-6xl"
          } ${
            viewMode === "project" && selectedWeek ? "pb-24 sm:pb-6" : ""
          }`}
        >
          {!configured && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-neutral-900">
                URL Google Apps Script belum diisi
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Isi{" "}
                <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-800">
                  NEXT_PUBLIC_APPS_SCRIPT_URL
                </code>{" "}
                di <code className="font-mono text-xs">.env.local</code> lalu
                restart server.
              </p>
            </div>
          )}

          {configured && loadError && (
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-white p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="text-sm font-medium text-neutral-900">
                    Gagal memuat data dari Google Drive
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">{loadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Coba Lagi
              </button>
            </div>
          )}

          {configured && (isLoadingProjects || isLoadingWeeks) && !loadError && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white py-20 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
              <p className="mt-3 text-sm text-neutral-500">
                {isLoadingProjects
                  ? "Memuat daftar proyek..."
                  : `Memuat data ${selectedProject?.name ?? "proyek"}...`}
              </p>
            </div>
          )}

          {configured &&
            !isLoadingProjects &&
            !loadError &&
            projects.length === 0 && (
              <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
                <FolderOpen className="h-7 w-7 text-neutral-300" />
                <p className="mt-3 text-sm font-medium text-neutral-900">
                  Belum ada folder proyek di Google Drive
                </p>
                <p className="mt-1 max-w-sm text-xs text-neutral-500">
                  Buat subfolder proyek (misalnya Rodamas dan Pendopo) di dalam
                  folder induk Konstruksi.
                </p>
                <a
                  href={DRIVE_FOLDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  <ExternalLink className="h-4 w-4" />
                  Buka Folder Drive
                </a>
              </section>
            )}

          {/* Overview: Clean Separate Project Cards */}
          {configured &&
            !isLoadingProjects &&
            !loadError &&
            projects.length > 0 &&
            viewMode === "overview" && (
              <ProjectCardsGrid
                projects={projects}
                weeksByProject={weeksByProject}
                photosByWeek={photosByWeek}
                isLoadingPhotos={isLoadingOverviewPhotos}
                onOpenProject={handleOpenProject}
              />
            )}

          {/* Single Project Empty Weeks */}
          {configured &&
            !isLoadingProjects &&
            !isLoadingWeeks &&
            !loadError &&
            viewMode === "project" &&
            selectedProject &&
            weeks.length === 0 && (
              <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-16 text-center">
                <FolderOpen className="h-7 w-7 text-neutral-300" />
                <p className="mt-3 text-base font-semibold text-neutral-900">
                  Belum ada minggu di {selectedProject.name}
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Buat folder pertama untuk mulai mencatat progres dan foto.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCreateWeek("Minggu 1")}
                  disabled={isCreatingWeek}
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-neutral-900 px-5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                >
                  {isCreatingWeek ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>
                    {isCreatingWeek ? "Membuat..." : "Mulai Minggu 1"}
                  </span>
                </button>
              </section>
            )}

          {/* Single Project Workspace */}
          {!isLoadingProjects &&
            !isLoadingWeeks &&
            viewMode === "project" &&
            selectedProject &&
            selectedWeek && (
              <>
                {/* Sub-tabs (Desktop & Tablet): Ringkasan | Input & Upload | Kurva-S & Jadwal */}
                <div className="print-hide hidden items-center gap-1 border-b border-neutral-200 sm:flex">
                  {(
                    [
                      { id: "summary", label: "Ringkasan" },
                      { id: "input", label: "Input & Upload" },
                      { id: "schedule", label: "Kurva-S & Jadwal" },
                    ] as const
                  ).map((tab) => {
                    const active = projectTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setProjectTab(tab.id)}
                        className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                          active
                            ? "border-neutral-900 text-neutral-900"
                            : "border-transparent text-neutral-400 hover:text-neutral-700"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab 1: Ringkasan (Compact, 1-Screen & Informative) */}
                {projectTab === "summary" && (
                  <div className="space-y-4">
                    <ProjectOverview
                      projectName={selectedProject.name}
                      selectedWeek={selectedWeek}
                      weeks={weeks}
                      currentReport={currentReport}
                      photosCount={photos.length}
                      totalProjectPhotos={totalProjectPhotos}
                      onGoToInput={() => setProjectTab("input")}
                      onGoToSchedule={() => setProjectTab("schedule")}
                    />

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
                      <div className="xl:col-span-6">
                        <SCurveChart
                          key={`${selectedProject.id}-summary-chart`}
                          projectName={selectedProject.name}
                          weeks={weeks}
                          selectedWeekId={selectedWeek.id}
                          selectedWeekName={selectedWeek.name}
                          activeReport={currentReport}
                          defaultMode="simple"
                          compact
                        />
                      </div>

                      <div className="xl:col-span-6">
                        <PhotoSection
                          key={`${selectedProject.id}-summary-photos`}
                          projectName={selectedProject.name}
                          folderId={selectedWeek.id}
                          weekName={selectedWeek.name}
                          reportDate={currentReport?.updated_at ?? ""}
                          photos={photos}
                          weeks={weeks}
                          photosByWeek={photosByWeek}
                          isLoadingPhotos={isLoadingDetail}
                          isLoadingAllWeekPhotos={isLoadingAllWeekPhotos}
                          showUploadForm={false}
                          defaultGalleryMode={
                            photos.length > 0 ? "current" : "timeline"
                          }
                          onEnsureAllWeekPhotos={ensureAllWeekPhotos}
                          onPhotosUploaded={handlePhotosUploaded}
                          onNotify={notify}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Input & Upload (Clean focused form + photo uploader) */}
                {projectTab === "input" && (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
                    <div className="xl:col-span-5">
                      <ReportForm
                        key={`${selectedWeek.id}-${currentReport?.updated_at ?? "empty"}-${isLoadingDetail ? "loading" : "ready"}`}
                        projectName={selectedProject.name}
                        weekName={selectedWeek.name}
                        report={currentReport}
                        isLoading={isLoadingDetail}
                        isSaving={isSavingReport}
                        onSave={handleSaveReport}
                      />
                    </div>

                    <div className="xl:col-span-7">
                      <PhotoSection
                        key={`${selectedProject.id}-input-photos`}
                        projectName={selectedProject.name}
                        folderId={selectedWeek.id}
                        weekName={selectedWeek.name}
                        reportDate={currentReport?.updated_at ?? ""}
                        photos={photos}
                        weeks={weeks}
                        photosByWeek={photosByWeek}
                        isLoadingPhotos={isLoadingDetail}
                        isLoadingAllWeekPhotos={isLoadingAllWeekPhotos}
                        showUploadForm
                        defaultGalleryMode="current"
                        onEnsureAllWeekPhotos={ensureAllWeekPhotos}
                        onPhotosUploaded={handlePhotosUploaded}
                        onNotify={notify}
                      />
                    </div>
                  </div>
                )}

                {/* Tab 3: Kurva-S & Jadwal (Full A-J Time Schedule + Print PDF) */}
                {projectTab === "schedule" && (
                  <SCurveChart
                    key={`${selectedProject.id}-full-chart`}
                    projectName={selectedProject.name}
                    weeks={weeks}
                    selectedWeekId={selectedWeek.id}
                    selectedWeekName={selectedWeek.name}
                    activeReport={currentReport}
                    showPrintButton
                  />
                )}
              </>
            )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Project View) */}
      {!isLoadingProjects &&
        !isLoadingWeeks &&
        viewMode === "project" &&
        selectedProject &&
        selectedWeek && (
          <nav
            aria-label="Navigasi proyek"
            className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-md print:hidden sm:hidden"
          >
            <div className="grid grid-cols-3 px-2 py-1.5">
              {(
                [
                  { id: "summary", label: "Ringkasan", icon: LayoutDashboard },
                  { id: "input", label: "Input & Foto", icon: ClipboardEdit },
                  { id: "schedule", label: "Kurva-S", icon: LineChart },
                ] as const
              ).map((tab) => {
                const active = projectTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setProjectTab(tab.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? "text-neutral-900"
                        : "text-neutral-400 active:bg-neutral-100"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                        active ? "bg-neutral-900 text-white" : ""
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

      {createModalOpen && selectedProject && (
        <CreateWeekModal
          key={`${selectedProject.id}-${createDefaultName}`}
          open={createModalOpen}
          projectName={selectedProject.name}
          suggestedName={createDefaultName}
          isSubmitting={isCreatingWeek}
          onClose={() => setCreateModalOpen(false)}
          onSubmit={handleCreateWeek}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
