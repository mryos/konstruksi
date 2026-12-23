"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Camera, Image as ImageIcon } from "lucide-react";
import { DriveImage } from "@/components/DriveImage";
import { PhotoModal } from "@/components/PhotoModal";
import {
  formatDateID,
  formatDeviation,
  formatPercent,
} from "@/lib/format";
import type { ProjectItem, WeekPhoto, WeekSummary } from "@/types/project";

interface ProjectCardsGridProps {
  projects: ProjectItem[];
  weeksByProject: Record<string, WeekSummary[]>;
  photosByWeek: Record<string, WeekPhoto[]>;
  isLoadingPhotos: boolean;
  onOpenProject: (projectId: string, weekId?: string) => void;
}

interface PhotoWithWeek {
  photo: WeekPhoto;
  weekName: string;
  dateLabel: string;
}

export function ProjectCardsGrid({
  projects,
  weeksByProject,
  photosByWeek,
  isLoadingPhotos,
  onOpenProject,
}: ProjectCardsGridProps) {
  const [lightboxPhotos, setLightboxPhotos] = useState<WeekPhoto[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const openGallery = (
    projectName: string,
    items: PhotoWithWeek[],
    index: number
  ) => {
    setLightboxPhotos(
      items.map((item) => {
        const label = item.dateLabel
          ? `${item.weekName} · ${item.dateLabel}`
          : item.weekName;
        return {
          ...item.photo,
          name: `${projectName} · ${label} — ${item.photo.name}`,
        };
      })
    );
    setLightboxIndex(index);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {projects.map((project) => {
          const weeks = weeksByProject[project.id] ?? [];
          const latestWeek = weeks.length > 0 ? weeks[weeks.length - 1] : null;

          // Kumpulkan seluruh foto proyek dari minggu terbaru ke minggu terlama
          // agar cover card selalu menampilkan foto terbaru yang benar-benar ada
          const allProjectPhotos: PhotoWithWeek[] = [];
          for (let i = weeks.length - 1; i >= 0; i -= 1) {
            const w = weeks[i];
            const wDate = formatDateID(w.report?.updated_at ?? "");
            const wPhotos = photosByWeek[w.id] ?? [];
            for (const p of wPhotos) {
              allProjectPhotos.push({
                photo: p,
                weekName: w.name,
                dateLabel: wDate,
              });
            }
          }

          const coverItem = allProjectPhotos[0] ?? null;
          const extraItems = allProjectPhotos.slice(1, 4);
          const totalPhotos = allProjectPhotos.length;

          const target = latestWeek?.report?.rencana_persen ?? 0;
          const nyata = latestWeek?.report?.realisasi_persen ?? 0;
          const deviasi = formatDeviation(nyata, target);
          const hasData = Boolean(latestWeek);
          const onTrack = nyata >= target;
          const catatan = latestWeek?.report?.catatan ?? "";
          const updatedAt = latestWeek?.report?.updated_at ?? "";
          const dateLabel = formatDateID(updatedAt);

          const coverBadge = coverItem
            ? coverItem.dateLabel
              ? `${coverItem.weekName} · ${coverItem.dateLabel}`
              : coverItem.weekName
            : "";

          return (
            <article
              key={project.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors hover:border-neutral-300"
            >
              {/* Cover Image (16:10) */}
              <div className="relative aspect-16/10 w-full overflow-hidden border-b border-neutral-100 bg-neutral-50">
                {isLoadingPhotos && !coverItem && hasData ? (
                  <div className="h-full w-full animate-pulse bg-neutral-100" />
                ) : coverItem ? (
                  <button
                    type="button"
                    onClick={() => openGallery(project.name, allProjectPhotos, 0)}
                    className="group block h-full w-full focus:outline-none"
                  >
                    <DriveImage
                      url={coverItem.photo.url}
                      fileId={coverItem.photo.id}
                      alt={coverItem.photo.description || project.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-neutral-300">
                    <ImageIcon className="h-8 w-8" />
                    <span className="text-xs font-medium text-neutral-400">
                      Belum ada foto lapangan
                    </span>
                  </div>
                )}

                {coverItem && coverBadge && (
                  <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    Foto terbaru · {coverBadge}
                  </span>
                )}

                {totalPhotos > 0 && (
                  <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    <Camera className="h-3 w-3" />
                    {totalPhotos} foto
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-neutral-900">
                      {project.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
                      <CalendarDays className="h-3.5 w-3.5 text-neutral-400" />
                      {latestWeek ? (
                        <span>
                          <strong className="font-bold text-neutral-900">
                            {latestWeek.name}
                          </strong>
                          {dateLabel ? ` · ${dateLabel}` : ""}
                          <span className="text-neutral-400">
                            {" "}
                            · {weeks.length} minggu
                          </span>
                        </span>
                      ) : (
                        <span className="text-neutral-400">Belum ada minggu</span>
                      )}
                    </div>
                  </div>

                  {hasData ? (
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        onTrack
                          ? "border-emerald-200 text-emerald-700"
                          : "border-orange-200 text-orange-700"
                      }`}
                    >
                      {onTrack
                        ? deviasi > 0
                          ? `Lebih cepat ${formatPercent(deviasi, true)}`
                          : "Sesuai target"
                        : `Tertinggal ${formatPercent(deviasi, true)}`}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full border border-neutral-200 px-2.5 py-0.5 text-[11px] font-medium text-neutral-400">
                      Kosong
                    </span>
                  )}
                </div>

                {/* Metrics */}
                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-neutral-400">Target</p>
                    <p className="tabular-nums mt-0.5 text-2xl font-semibold text-neutral-900">
                      {formatPercent(target)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-400">Progres Nyata</p>
                    <p
                      className={`tabular-nums mt-0.5 text-2xl font-semibold ${
                        !hasData
                          ? "text-neutral-900"
                          : onTrack
                            ? "text-emerald-600"
                            : "text-orange-600"
                      }`}
                    >
                      {formatPercent(nyata)}
                    </p>
                  </div>
                </div>

                {/* Slim Progress Bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      !hasData
                        ? "bg-neutral-300"
                        : onTrack
                          ? "bg-emerald-500"
                          : "bg-orange-500"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, nyata))}%`,
                    }}
                  />
                </div>

                {/* Extra latest thumbnails (from any week) */}
                {extraItems.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {extraItems.map((item, idx) => (
                      <button
                        key={`${item.weekName}-${item.photo.id || item.photo.name}-${idx}`}
                        type="button"
                        onClick={() =>
                          openGallery(project.name, allProjectPhotos, idx + 1)
                        }
                        className="group overflow-hidden rounded-lg border border-neutral-200 bg-white text-left hover:border-neutral-400 focus:outline-none"
                      >
                        <div className="aspect-4/3 overflow-hidden bg-neutral-50">
                          <DriveImage
                            url={item.photo.url}
                            fileId={item.photo.id}
                            alt={item.photo.description || `${item.weekName} - ${item.photo.name}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <p className="truncate px-1.5 py-1 text-[10px] font-medium text-neutral-600">
                          {item.dateLabel
                            ? `${item.weekName} · ${item.dateLabel}`
                            : item.weekName}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                {catatan && (
                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                    {catatan}
                  </p>
                )}

                {/* Card Footer CTA */}
                <div className="mt-auto pt-5">
                  <div className="mb-3 border-t border-neutral-100 pt-3 text-[11px] text-neutral-400">
                    {latestWeek && dateLabel ? (
                      <>
                        Minggu berjalan:{" "}
                        <strong className="font-semibold text-neutral-700">
                          {latestWeek.name}
                        </strong>{" "}
                        · {dateLabel}
                      </>
                    ) : (
                      "Belum ada tanggal laporan"
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id, latestWeek?.id)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
                  >
                    <span>
                      {hasData ? `Buka ${project.name}` : `Mulai ${project.name}`}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <PhotoModal
        photos={lightboxPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </>
  );
}
