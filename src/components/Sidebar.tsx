"use client";

import { useState } from "react";
import {
  Building2,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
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
  const [collapsed, setCollapsed] = useState(false);

  const renderNavContent = (isDesktopCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-neutral-100 ${
          isDesktopCollapsed ? "justify-center px-2" : "justify-between px-3.5"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white">
            <Building2 className="h-3.5 w-3.5" />
          </div>
          {!isDesktopCollapsed && (
            <span className="truncate text-[13px] font-semibold tracking-tight text-neutral-900">
              Konstruksi
            </span>
          )}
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
      <nav
        className={`flex-1 space-y-5 overflow-y-auto py-4 ${
          isDesktopCollapsed ? "px-2" : "px-2.5"
        }`}
      >
        <div>
          <button
            type="button"
            title="Semua Proyek"
            onClick={() => {
              onSelectOverview();
              onCloseMobile();
            }}
            className={`flex w-full items-center rounded-xl text-[13px] font-medium transition-colors ${
              isDesktopCollapsed
                ? "justify-center p-2.5"
                : "gap-2 px-2.5 py-2"
            } ${
              viewMode === "overview"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            {!isDesktopCollapsed && <span className="truncate">Semua Proyek</span>}
          </button>
        </div>

        <div className="space-y-1">
          {!isDesktopCollapsed && (
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Proyek
            </p>
          )}

          {isLoadingProjects ? (
            <div className="space-y-2 px-1">
              <div className="h-8 animate-pulse rounded-xl bg-neutral-100" />
              <div className="h-8 animate-pulse rounded-xl bg-neutral-100" />
            </div>
          ) : projects.length === 0 ? (
            !isDesktopCollapsed && (
              <p className="px-2.5 text-xs text-neutral-400">Belum ada</p>
            )
          ) : (
            projects.map((project) => {
              const isActive =
                viewMode === "project" && project.id === selectedProjectId;
              const weeks = weeksByProject[project.id] ?? [];
              const latest = weeks.length > 0 ? weeks[weeks.length - 1] : null;
              const target = latest?.report?.rencana_persen ?? 0;
              const capaian = latest?.report?.realisasi_persen ?? 0;
              const hasData = Boolean(latest);
              const onTrack = capaian >= target;
              const dotColor = !hasData
                ? "bg-neutral-300"
                : onTrack
                  ? "bg-emerald-500"
                  : "bg-orange-500";

              return (
                <button
                  key={project.id}
                  type="button"
                  title={`${project.name}${hasData ? ` · ${formatPercent(capaian)}` : ""}`}
                  onClick={() => {
                    onSelectProject(project.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center rounded-xl text-left text-[13px] font-medium transition-colors ${
                    isDesktopCollapsed
                      ? "justify-center p-2.5"
                      : "justify-between gap-1.5 px-2.5 py-2"
                  } ${
                    isActive
                      ? "bg-neutral-100 text-neutral-900"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  {isDesktopCollapsed ? (
                    <span className="relative flex h-5 w-5 items-center justify-center text-[11px] font-bold text-neutral-700">
                      {project.name.slice(0, 1).toUpperCase()}
                      <span
                        className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-white ${dotColor}`}
                      />
                    </span>
                  ) : (
                    <>
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                        />
                        <span className="truncate">{project.name}</span>
                      </span>
                      {hasData && (
                        <span className="tabular-nums shrink-0 text-[11px] font-medium text-neutral-400">
                          {formatPercent(capaian)}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })
          )}
        </div>
      </nav>

      {/* Footer + Collapse Toggle (Desktop) */}
      <div className="border-t border-neutral-100 p-2.5">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          title={isDesktopCollapsed ? "Lebarkan sidebar" : "Sempitkan sidebar"}
          aria-label={isDesktopCollapsed ? "Lebarkan sidebar" : "Sempitkan sidebar"}
          className={`hidden w-full items-center rounded-lg p-1.5 text-[11px] font-medium text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 lg:flex ${
            isDesktopCollapsed ? "justify-center" : "justify-between px-2"
          }`}
        >
          {!isDesktopCollapsed && <span>{projects.length} proyek</span>}
          {isDesktopCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <p className="px-2 py-1 text-[11px] text-neutral-400 lg:hidden">
          {projects.length} proyek terdaftar
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Narrow Sidebar (w-48 = 192px, collapsible to w-14 = 56px) */}
      <aside
        className={`hidden shrink-0 border-r border-neutral-200 bg-white transition-[width] duration-200 print:hidden lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? "w-14" : "w-48"
        }`}
      >
        {renderNavContent(collapsed)}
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
          <aside className="relative z-10 h-full w-60 max-w-[80vw] border-r border-neutral-200 bg-white shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
