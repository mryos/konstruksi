"use client";

import { useMemo, useRef, useState } from "react";
import {
  Camera,
  ChevronDown,
  Image as ImageIcon,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  compressImageToBase64,
  type CompressedImage,
} from "@/lib/image-compress";
import { formatBytes, formatDateID, formatPercent } from "@/lib/format";
import { uploadPhoto } from "@/lib/apps-script";
import { DriveImage } from "@/components/DriveImage";
import { PhotoModal } from "@/components/PhotoModal";
import type { WeekPhoto, WeekSummary } from "@/types/project";

type GalleryMode = "current" | "timeline" | "compare";

interface PhotoSectionProps {
  projectName: string;
  folderId: string;
  weekName: string;
  reportDate: string;
  photos: WeekPhoto[];
  weeks: WeekSummary[];
  photosByWeek: Record<string, WeekPhoto[]>;
  isLoadingPhotos: boolean;
  isLoadingAllWeekPhotos: boolean;
  showUploadForm?: boolean;
  defaultGalleryMode?: GalleryMode;
  onEnsureAllWeekPhotos: () => void;
  onPhotosUploaded: () => Promise<void>;
  onNotify: (
    variant: "success" | "error" | "info",
    title: string,
    description?: string
  ) => void;
}

interface QueuedPhoto {
  id: string;
  compressed: CompressedImage;
}

function formatWeekDateLabel(weekName: string, dateText: string): string {
  const formatted = formatDateID(dateText);
  return formatted ? `${weekName} · ${formatted}` : weekName;
}

function GalleryCard({
  photo,
  weekName,
  dateLabel,
  onClick,
}: {
  photo: WeekPhoto;
  weekName: string;
  dateLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition-colors hover:border-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-neutral-50">
        <DriveImage
          url={photo.url}
          fileId={photo.id}
          alt={photo.description || `${weekName} - ${photo.name}`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="space-y-0.5 px-2.5 py-2">
        <p className="truncate text-[11px] font-semibold text-neutral-900">
          {weekName}
          {dateLabel ? (
            <span className="font-normal text-neutral-400"> · {dateLabel}</span>
          ) : null}
        </p>
        {photo.description && (
          <p className="line-clamp-1 text-[11px] text-neutral-500">
            {photo.description}
          </p>
        )}
      </div>
    </button>
  );
}

function CompareColumn({
  label,
  weeks,
  selectedWeekId,
  photosByWeek,
  isLoading,
  onSelectWeek,
  onOpenPhoto,
}: {
  label: string;
  weeks: WeekSummary[];
  selectedWeekId: string;
  photosByWeek: Record<string, WeekPhoto[]>;
  isLoading: boolean;
  onSelectWeek: (weekId: string) => void;
  onOpenPhoto: (week: WeekSummary, index: number) => void;
}) {
  const week = weeks.find((w) => w.id === selectedWeekId) ?? null;
  const weekPhotos = week ? photosByWeek[week.id] ?? [] : [];
  const dateLabel = formatDateID(week?.report?.updated_at ?? "");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeIdx = selectedIdx < weekPhotos.length ? selectedIdx : 0;
  const activePhoto = weekPhotos[safeIdx] ?? null;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          {label}
        </span>
        {week && (
          <span className="tabular-nums text-[11px] font-medium text-neutral-600">
            Capaian {formatPercent(week.report?.realisasi_persen ?? 0)}
          </span>
        )}
      </div>

      <div className="relative">
        <select
          value={selectedWeekId}
          onChange={(e) => {
            onSelectWeek(e.target.value);
            setSelectedIdx(0);
          }}
          aria-label={`Pilih minggu ${label}`}
          className="rodamas-select h-9 w-full cursor-pointer rounded-lg border border-neutral-200 bg-neutral-50/70 pr-8 pl-3 text-xs font-medium text-neutral-900 outline-none focus:border-neutral-900"
        >
          {weeks.map((w) => {
            const d = formatDateID(w.report?.updated_at ?? "");
            return (
              <option key={w.id} value={w.id}>
                {d ? `${w.name} (${d})` : w.name}
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
      </div>

      {isLoading && weekPhotos.length === 0 ? (
        <div className="aspect-4/3 animate-pulse rounded-lg bg-neutral-100" />
      ) : activePhoto && week ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onOpenPhoto(week, safeIdx)}
            className="group relative block aspect-4/3 w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 focus:outline-none"
          >
            <DriveImage
              url={activePhoto.url}
              fileId={activePhoto.id}
              alt={activePhoto.description || `${week.name} - ${activePhoto.name}`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
              {formatWeekDateLabel(week.name, week.report?.updated_at ?? "")}
            </span>
          </button>

          {activePhoto.description && (
            <p className="line-clamp-1 text-[11px] text-neutral-600">
              {activePhoto.description}
            </p>
          )}

          {weekPhotos.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {weekPhotos.map((p, idx) => (
                <button
                  key={p.id || `${p.name}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`h-11 w-14 shrink-0 overflow-hidden rounded-md border transition-all ${
                    idx === safeIdx
                      ? "border-neutral-900 ring-1 ring-neutral-900"
                      : "border-neutral-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <DriveImage
                    url={p.url}
                    fileId={p.id}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex aspect-4/3 flex-col items-center justify-center rounded-lg border border-dashed border-neutral-200 text-center">
          <ImageIcon className="h-5 w-5 text-neutral-300" />
          <p className="mt-1.5 text-[11px] text-neutral-400">
            Belum ada foto{dateLabel ? ` (${dateLabel})` : ""}
          </p>
        </div>
      )}
    </div>
  );
}

export function PhotoSection({
  projectName,
  folderId,
  weekName,
  reportDate,
  photos,
  weeks,
  photosByWeek,
  isLoadingPhotos,
  isLoadingAllWeekPhotos,
  showUploadForm = true,
  defaultGalleryMode = "current",
  onEnsureAllWeekPhotos,
  onPhotosUploaded,
  onNotify,
}: PhotoSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [queued, setQueued] = useState<QueuedPhoto[]>([]);
  const [description, setDescription] = useState("");
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressProgress, setCompressProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const [galleryMode, setGalleryMode] = useState<GalleryMode>(defaultGalleryMode);
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false);
  const [beforeWeekId, setBeforeWeekId] = useState<string>("");
  const [afterWeekId, setAfterWeekId] = useState<string>("");

  const [lightboxPhotos, setLightboxPhotos] = useState<WeekPhoto[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const currentDateLabel = formatDateID(reportDate);

  // Resolusi default perbandingan: minggu pertama vs minggu terakhir
  const resolvedBeforeId =
    beforeWeekId && weeks.some((w) => w.id === beforeWeekId)
      ? beforeWeekId
      : weeks[0]?.id ?? folderId;
  const resolvedAfterId =
    afterWeekId && weeks.some((w) => w.id === afterWeekId)
      ? afterWeekId
      : weeks[weeks.length - 1]?.id ?? folderId;

  const openLightbox = (items: WeekPhoto[], index: number) => {
    setLightboxPhotos(items);
    setLightboxIndex(index);
  };

  const openWeekLightbox = (week: WeekSummary, index: number) => {
    const list = photosByWeek[week.id] ?? [];
    const label = formatWeekDateLabel(week.name, week.report?.updated_at ?? "");
    openLightbox(
      list.map((p) => ({
        ...p,
        name: `${projectName} · ${label} — ${p.name}`,
      })),
      index
    );
  };

  const handleChangeGalleryMode = (mode: GalleryMode) => {
    setGalleryMode(mode);
    if (mode === "timeline" || mode === "compare") {
      onEnsureAllWeekPhotos();
    }
  };

  // Gabungan foto lintas minggu beserta offset lightbox yang dihitung secara murni (tanpa mutasi saat render)
  const { timelineGroups, timelineFlatLightbox } = useMemo(() => {
    const groups: Array<{
      week: WeekSummary;
      photos: WeekPhoto[];
      dateLabel: string;
      startOffset: number;
    }> = [];
    const flat: WeekPhoto[] = [];

    for (const week of weeks) {
      const list =
        week.id === folderId ? photos : photosByWeek[week.id] ?? [];
      const dateLabel = formatDateID(week.report?.updated_at ?? "");
      const label = dateLabel ? `${week.name} · ${dateLabel}` : week.name;
      const startOffset = flat.length;

      groups.push({ week, photos: list, dateLabel, startOffset });
      for (const p of list) {
        flat.push({
          ...p,
          name: `${projectName} · ${label} — ${p.name}`,
        });
      }
    }

    return { timelineGroups: groups, timelineFlatLightbox: flat };
  }, [weeks, folderId, photos, photosByWeek, projectName]);

  const totalTimelinePhotos = timelineFlatLightbox.length;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length === 0) {
      onNotify(
        "error",
        "Format file tidak didukung",
        "Pilih file foto (JPG, PNG, atau kamera HP)."
      );
      return;
    }

    setIsCompressing(true);
    setCompressProgress({ current: 0, total: files.length });
    try {
      const results: QueuedPhoto[] = [];
      for (let i = 0; i < files.length; i += 1) {
        setCompressProgress({ current: i + 1, total: files.length });
        const compressed = await compressImageToBase64(files[i]);
        results.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
          compressed,
        });
      }
      setQueued((prev) => [...prev, ...results]);
    } catch (err) {
      onNotify(
        "error",
        "Gagal memproses foto",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setIsCompressing(false);
      setCompressProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemoveQueued = (id: string) => {
    setQueued((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queued.length === 0) {
      onNotify(
        "info",
        "Belum ada foto dipilih",
        "Tekan 'Pilih / Ambil Foto' terlebih dahulu."
      );
      return;
    }
    if (isUploading) return;

    setIsUploading(true);
    setUploadProgress({ current: 0, total: queued.length });

    let successCount = 0;
    const failedItems: QueuedPhoto[] = [];
    let lastError = "";

    for (let i = 0; i < queued.length; i += 1) {
      const item = queued[i];
      setUploadProgress({ current: i + 1, total: queued.length });
      try {
        await uploadPhoto({
          folderId,
          fileName: item.compressed.fileName,
          mimeType: item.compressed.mimeType,
          base64: item.compressed.base64,
          description: description.trim(),
        });
        successCount += 1;
      } catch (err) {
        failedItems.push(item);
        lastError =
          err instanceof Error ? err.message : "Gagal mengupload foto.";
      }
    }

    setQueued(failedItems);
    if (failedItems.length === 0) {
      setDescription("");
    }
    setUploadProgress(null);
    setIsUploading(false);

    if (successCount > 0) {
      await onPhotosUploaded();
    }

    if (failedItems.length === 0) {
      onNotify(
        "success",
        `${successCount} foto berhasil dikirim`,
        `${projectName} · ${weekName}`
      );
    } else if (successCount > 0) {
      onNotify(
        "info",
        `${successCount} berhasil, ${failedItems.length} gagal`,
        lastError
      );
    } else {
      onNotify("error", "Foto gagal dikirim", lastError);
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:gap-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Bukti Foto
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            {showUploadForm ? "Upload ke " : "Dokumentasi "}
            {projectName} · <strong className="font-semibold text-neutral-700">{weekName}</strong>
            {currentDateLabel ? ` · ${currentDateLabel}` : ""}
          </p>
        </div>
        <span className="text-xs text-neutral-400">
          {galleryMode === "current"
            ? `${photos.length} foto`
            : `${totalTimelinePhotos} total foto`}
        </span>
      </div>

      {/* Upload Form (hidden in compact Ringkasan view) */}
      {showUploadForm && (
        <form onSubmit={handleSubmit} className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void handleFilesSelected(e.target.files)}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || isCompressing}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition-colors hover:border-neutral-500 hover:text-neutral-900 disabled:opacity-50"
        >
          {isCompressing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4 text-neutral-500" />
          )}
          <span>
            {isCompressing && compressProgress
              ? `Mengompres foto ${compressProgress.current}/${compressProgress.total}...`
              : "Pilih / Ambil Foto"}
          </span>
        </button>

        <p className="text-center text-[11px] text-neutral-400">
          Otomatis dikompres di HP (maks. 1280px, ~150–450 KB) sebelum dikirim.
        </p>

        {queued.length > 0 && (
          <div className="space-y-2 rounded-xl border border-neutral-200 p-2.5">
            <div className="flex items-center justify-between px-0.5 text-xs">
              <span className="font-medium text-neutral-600">
                {queued.length} foto dipilih
              </span>
              {!isUploading && (
                <button
                  type="button"
                  onClick={() => setQueued([])}
                  className="text-neutral-400 hover:text-rose-600"
                >
                  Hapus semua
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {queued.map((item) => (
                <div
                  key={item.id}
                  className="relative overflow-hidden rounded-lg border border-neutral-200 bg-white"
                >
                  <img
                    src={item.compressed.previewUrl}
                    alt={item.compressed.fileName}
                    className="aspect-4/3 w-full object-cover"
                  />
                  <div className="px-1.5 py-1 text-[10px] leading-tight text-neutral-500">
                    <span className="text-neutral-400 line-through">
                      {formatBytes(item.compressed.originalSize)}
                    </span>{" "}
                    →{" "}
                    <span className="font-medium text-emerald-700">
                      {formatBytes(item.compressed.compressedSize)}
                    </span>
                    {item.compressed.savedPercent > 0 && (
                      <span className="block text-[9px] text-neutral-400">
                        Hemat {item.compressed.savedPercent}%
                      </span>
                    )}
                  </div>
                  {!isUploading && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQueued(item.id)}
                      aria-label="Hapus foto"
                      className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-neutral-700 shadow-xs hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <input
          id="photo-description-input"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isUploading}
          placeholder="Keterangan Foto (Contoh: Cek cor pondasi depan)"
          className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-base text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
        />

        {uploadProgress && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-neutral-500">
              <span>
                Mengirim {uploadProgress.current} dari {uploadProgress.total}...
              </span>
              <span className="tabular-nums">
                {Math.round(
                  (uploadProgress.current / uploadProgress.total) * 100
                )}
                %
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{
                  width: `${
                    (uploadProgress.current / uploadProgress.total) * 100
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isUploading || isCompressing || queued.length === 0}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
        >
          {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {isUploading
              ? "Mengirim..."
              : queued.length > 0
                ? `Kirim Foto (${queued.length})`
                : "Kirim Foto"}
          </span>
        </button>
        </form>
      )}

      {/* Gallery Header + Segmented Toggle */}
      <div className={`space-y-4 ${showUploadForm ? "border-t border-neutral-100 pt-5" : ""}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="grid w-full grid-cols-3 rounded-xl border border-neutral-200 bg-neutral-50 p-1 sm:inline-flex sm:w-auto"
            role="tablist"
            aria-label="Mode galeri foto"
          >
            {(
              [
                { id: "current", label: "Minggu Ini" },
                { id: "timeline", label: "Semua" },
                { id: "compare", label: "Bandingkan" },
              ] as const
            ).map((tab) => {
              const active = galleryMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleChangeGalleryMode(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-neutral-900 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            {galleryMode === "timeline" && (
              <button
                type="button"
                onClick={() => setOnlyWithPhotos((prev) => !prev)}
                className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  onlyWithPhotos
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {onlyWithPhotos ? "Menampilkan: Ada Foto" : "Filter: Ada Foto"}
              </button>
            )}

            {isLoadingAllWeekPhotos &&
              (galleryMode === "timeline" || galleryMode === "compare") && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Memuat...
                </span>
              )}
          </div>
        </div>

        {/* Mode 1: Current Week */}
        {galleryMode === "current" &&
          (isLoadingPhotos ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="aspect-4/3 animate-pulse rounded-xl bg-neutral-100"
                />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 py-10 text-center">
              <ImageIcon className="h-6 w-6 text-neutral-300" />
              <p className="mt-2 text-xs text-neutral-400">
                Belum ada foto untuk {weekName}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <GalleryCard
                  key={photo.id || `${photo.name}-${index}`}
                  photo={photo}
                  weekName={weekName}
                  dateLabel={currentDateLabel}
                  onClick={() =>
                    openLightbox(
                      photos.map((p) => ({
                        ...p,
                        name: `${projectName} · ${formatWeekDateLabel(weekName, reportDate)} — ${p.name}`,
                      })),
                      index
                    )
                  }
                />
              ))}
            </div>
          ))}

        {/* Mode 2: All Weeks Timeline */}
        {galleryMode === "timeline" && (
          <div className="space-y-3">
            {timelineGroups
              .filter((g) => !onlyWithPhotos || g.photos.length > 0)
              .map((group) => {
                const target = group.week.report?.rencana_persen ?? 0;
                const capaian = group.week.report?.realisasi_persen ?? 0;
                const onTrack = capaian >= target;
                const isLoadingThis =
                  isLoadingAllWeekPhotos &&
                  photosByWeek[group.week.id] === undefined;

                return (
                  <div
                    key={group.week.id}
                    className="rounded-xl border border-neutral-200/80 bg-neutral-50/40 p-3 sm:p-3.5"
                  >
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            group.photos.length > 0
                              ? "bg-neutral-900"
                              : "bg-neutral-300"
                          }`}
                        />
                        <h3 className="text-xs font-bold text-neutral-900">
                          {group.week.name}
                        </h3>
                        {group.dateLabel && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 ring-1 ring-neutral-200/70">
                            {group.dateLabel}
                          </span>
                        )}
                      </div>
                      <span
                        className={`tabular-nums inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          onTrack
                            ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-700"
                            : "border-orange-200/80 bg-orange-50/70 text-orange-700"
                        }`}
                      >
                        Target {formatPercent(target)} · Capaian{" "}
                        {formatPercent(capaian)}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      {group.photos.length === 0 ? (
                        isLoadingThis ? (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            <div className="aspect-4/3 animate-pulse rounded-lg bg-neutral-200/60" />
                            <div className="aspect-4/3 animate-pulse rounded-lg bg-neutral-200/60" />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 rounded-lg border border-dashed border-neutral-200 bg-white px-3 py-2 text-[11px] text-neutral-400">
                            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-neutral-300" />
                            <span>Belum ada foto pada minggu ini.</span>
                          </div>
                        )
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                          {group.photos.map((photo, idx) => (
                            <GalleryCard
                              key={photo.id || `${group.week.id}-${idx}`}
                              photo={photo}
                              weekName={group.week.name}
                              dateLabel={group.dateLabel}
                              onClick={() =>
                                openLightbox(
                                  timelineFlatLightbox,
                                  group.startOffset + idx
                                )
                              }
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

            {onlyWithPhotos &&
              timelineGroups.every((g) => g.photos.length === 0) && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 py-8 text-center">
                  <ImageIcon className="h-6 w-6 text-neutral-300" />
                  <p className="mt-2 text-xs text-neutral-400">
                    Belum ada minggu yang memiliki foto.
                  </p>
                </div>
              )}
          </div>
        )}

        {/* Mode 3: Before / After Side-by-Side Compare */}
        {galleryMode === "compare" && (
          <div className="space-y-3">
            {weeks.length < 2 && (
              <p className="rounded-lg border border-dashed border-neutral-200 px-3 py-2 text-[11px] text-neutral-500">
                Saat ini baru ada {weeks.length} minggu di {projectName}. Tambah{" "}
                <strong>Minggu 2</strong> agar bisa membandingkan perubahan
                sebelum dan sesudah.
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CompareColumn
                label="Sebelum"
                weeks={weeks}
                selectedWeekId={resolvedBeforeId}
                photosByWeek={{ ...photosByWeek, [folderId]: photos }}
                isLoading={isLoadingAllWeekPhotos}
                onSelectWeek={setBeforeWeekId}
                onOpenPhoto={openWeekLightbox}
              />
              <CompareColumn
                label="Sesudah"
                weeks={weeks}
                selectedWeekId={resolvedAfterId}
                photosByWeek={{ ...photosByWeek, [folderId]: photos }}
                isLoading={isLoadingAllWeekPhotos}
                onSelectWeek={setAfterWeekId}
                onOpenPhoto={openWeekLightbox}
              />
            </div>
          </div>
        )}
      </div>

      <PhotoModal
        photos={lightboxPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
