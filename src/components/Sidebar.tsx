"use client";

import { Building2, LayoutGrid, X } from "lucide-react";
import { APP_TITLE } from "@/lib/constants";
import { formatPercent } from "@/lib/format";
import type { ProjectItem, WeekSummary } from "@/types/project";

export type ViewMode = "overview" | "project";

interface SidebarProps {
  viewMode: ViewMode;
  projects: ProjectItem[];
  weeksByProject: Record<string, WeekSummary[]>;
  selectedProjectId: string;
  isLoadingProjects: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectOverview: () => void;
  onSelectProject: (projectId: string) => void;
}

export function Sidebar({
  viewMode,
  projects,
  weeksByProject,
  selectedProjectId,
  isLoadingProjects,
  mobileOpen,
  onCloseMobile,
  onSelectOverview,
  onSelectProject,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-100 px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="truncate text-sm font-semibold tracking-tight text-neutral-900">
            {APP_TITLE.replace(" Internal", "")}
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="rounded-lg p-1.5 text-neutral-400 hover:text-neutral-800 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Menu */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div>
          <button
            type="button"
            onClick={() => {
              onSelectOverview();
              onCloseMobile();
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              viewMode === "overview"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span>Semua Proyek</span>
          </button>
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Proyek
          </p>

          {isLoadingProjects ? (
            <div className="space-y-2 px-3">
              <div className="h-9 animate-pulse rounded-xl bg-neutral-100" />
              <div className="h-9 animate-pulse rounded-xl bg-neutral-100" />
            </div>
          ) : projects.length === 0 ? (
            <p className="px-3 text-xs text-neutral-400">Belum ada proyek</p>
          ) : (
            projects.map((project) => {
              const isActive =
                viewMode === "project" && project.id === selectedProjectId;
              const weeks = weeksByProject[project.id] ?? [];
              const latest = weeks.length > 0 ? weeks[weeks.length - 1] : null;
              const target = latest?.report?.rencana_persen ?? 0;
              const nyata = latest?.report?.realisasi_persen ?? 0;
              const hasData = Boolean(latest);
              const onTrack = nyata >= target;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    onSelectProject(project.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-neutral-100 text-neutral-900"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        !hasData
                          ? "bg-neutral-300"
                          : onTrack
                            ? "bg-emerald-500"
                            : "bg-orange-500"
                      }`}
                    />
                    <span className="truncate">{project.name}</span>
                  </span>
                  {hasData && (
                    <span className="tabular-nums shrink-0 text-xs font-medium text-neutral-400">
                      {formatPercent(nyata)}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </nav>

      {/* Subtle Footer */}
      <div className="border-t border-neutral-100 px-5 py-4 text-[11px] text-neutral-400">
        {projects.length} proyek terdaftar
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-neutral-200 bg-white print:hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] border-r border-neutral-200 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
