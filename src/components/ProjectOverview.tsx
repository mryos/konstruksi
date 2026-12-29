"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardEdit,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { extractWeekNumber } from "@/lib/apps-script";
import { formatDateID, formatDeviation, formatPercent } from "@/lib/format";
import {
  getProjectScheduleConfig,
  getScheduledWorkForWeek,
} from "@/lib/project-schedules";
import type { WeekPhoto, WeekSummary, WeeklyReport } from "@/types/project";

interface ProjectOverviewProps {
  projectName: string;
  selectedWeek: WeekSummary;
  weeks: WeekSummary[];
  currentReport: WeeklyReport | null;
  photosCount: number;
  totalProjectPhotos: number;
  onGoToInput: () => void;
  onGoToSchedule: () => void;
}

export function ProjectOverview({
  projectName,
  selectedWeek,
  weeks,
  currentReport,
  photosCount,
  totalProjectPhotos,
  onGoToInput,
  onGoToSchedule,
}: ProjectOverviewProps) {
  const scheduleConfig = getProjectScheduleConfig(projectName);
  const weekNum = extractWeekNumber(selectedWeek.name);
  const hasWeekNum = weekNum !== Number.MAX_SAFE_INTEGER;
  const [expandNote, setExpandNote] = useState(false);

  const target = currentReport?.rencana_persen ?? 0;
  const capaian = currentReport?.realisasi_persen ?? 0;
  const deviasi = formatDeviation(capaian, target);
  const isOnTrack = capaian >= target;
  const dateLabel = formatDateID(currentReport?.updated_at ?? "");
  const catatan = (currentReport?.catatan ?? "").trim();
  const isLongNote = catatan.length > 220;

  const totalScheduleWeeks = scheduleConfig
    ? scheduleConfig.baseline.length
    : weeks.length;
  const remainingWeeks =
    scheduleConfig && hasWeekNum
      ? Math.max(0, totalScheduleWeeks - weekNum)
      : null;

  const currentWeekPlan = useMemo(
    () =>
      scheduleConfig && hasWeekNum
        ? getScheduledWorkForWeek(scheduleConfig, weekNum)
        : [],
    [scheduleConfig, hasWeekNum, weekNum]
  );

  const nextWeekNum =
    scheduleConfig && hasWeekNum && weekNum < scheduleConfig.baseline.length
      ? weekNum + 1
      : null;
  const nextWeekMeta =
    scheduleConfig && nextWeekNum
      ? scheduleConfig.baseline.find((b) => b.weekNumber === nextWeekNum) ?? null
      : null;
  const nextWeekPlan = useMemo(
    () =>
      scheduleConfig && nextWeekNum
        ? getScheduledWorkForWeek(scheduleConfig, nextWeekNum)
        : [],
    [scheduleConfig, nextWeekNum]
  );

  return (
    <div className="space-y-4">
      {/* Compact Hero Progress Card */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Headline Progress */}
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2.5 py-0.5 font-semibold text-white">
                {selectedWeek.name}
                {scheduleConfig ? ` / ${totalScheduleWeeks}` : ""}
              </span>
              {dateLabel && (
                <span className="font-medium text-neutral-600">{dateLabel}</span>
              )}
              {scheduleConfig && remainingWeeks !== null && (
                <span className="inline-flex items-center gap-1 text-neutral-400">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  Sisa {remainingWeeks} minggu · {scheduleConfig.finishLabel}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3 sm:justify-start sm:gap-5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                  Capaian
                </p>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="tabular-nums text-3xl font-bold tracking-tight text-red-600 sm:text-4xl">
                    {formatPercent(capaian)}
                  </span>
                  <span className="text-xs text-neutral-400">/ 100%</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-1">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    isOnTrack
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                      : "border-red-200 bg-red-50/70 text-red-700"
                  }`}
                >
                  {isOnTrack ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {formatPercent(deviasi, true)}{" "}
                  {isOnTrack
                    ? deviasi > 0
                      ? "Lebih cepat"
                      : "Sesuai"
                    : "Tertinggal"}
                </span>
              </div>
            </div>

            {/* Secondary inline stats */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
              <span className="tabular-nums">
                Target:{" "}
                <strong className="font-semibold text-neutral-900">
                  {formatPercent(target)}
                </strong>
              </span>
              <span className="tabular-nums">
                Foto:{" "}
                <strong className="font-semibold text-neutral-900">
                  {photosCount}
                </strong>{" "}
                <span className="text-neutral-400">
                  ({totalProjectPhotos} total)
                </span>
              </span>
            </div>

            {/* Dual Progress Bar */}
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-red-600 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, capaian))}%` }}
              />
              {target > 0 && (
                <div
                  title={`Target ${formatPercent(target)}`}
                  style={{ left: `${Math.min(100, Math.max(0, target))}%` }}
                  className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-neutral-900"
                />
              )}
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="grid shrink-0 grid-cols-2 gap-2 lg:w-40 lg:grid-cols-1">
            <button
              type="button"
              onClick={onGoToInput}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 active:scale-[0.98]"
            >
              <ClipboardEdit className="h-3.5 w-3.5" />
              <span>Edit Progres</span>
            </button>
            <button
              type="button"
              onClick={onGoToInput}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 active:scale-[0.98]"
            >
              <Camera className="h-3.5 w-3.5 text-neutral-500" />
              <span>Upload Foto</span>
            </button>
          </div>
        </div>

        {/* Readable Note */}
        {catatan && (
          <div className="mt-4 border-t border-neutral-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Catatan {selectedWeek.name}
            </p>
            <p
              className={`mt-1 text-xs leading-relaxed text-neutral-700 ${
                isLongNote && !expandNote ? "line-clamp-3 sm:line-clamp-none" : ""
              }`}
            >
              {catatan}
            </p>
            {isLongNote && (
              <button
                type="button"
                onClick={() => setExpandNote((prev) => !prev)}
                className="mt-1 text-xs font-medium text-neutral-900 underline underline-offset-2 sm:hidden"
              >
                {expandNote ? "Ringkas" : "Baca selengkapnya"}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Work Package Progress & This/Next Week Focus */}
      {scheduleConfig && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900">
                  {scheduleConfig.categoryTitle}
                </h2>
                <p className="text-[11px] text-neutral-400">
                  {scheduleConfig.categorySubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToSchedule}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950"
              >
                <span>
                  Jadwal A–
                  {scheduleConfig.workItems[scheduleConfig.workItems.length - 1]?.code}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {scheduleConfig.categoryProgress.map((cat) => {
                const done = cat.completionPercent >= 100;
                const running = cat.completionPercent > 0 && cat.completionPercent < 100;

                return (
                  <div key={cat.code} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-[10px] font-bold text-neutral-700">
                          {cat.code}
                        </span>
                        <span className="truncate font-medium text-neutral-800">
                          {cat.name}
                        </span>
                        {done && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Selesai
                          </span>
                        )}
                      </div>
                      <span
                        className={`tabular-nums shrink-0 font-semibold ${
                          done
                            ? "text-emerald-700"
                            : running
                              ? "text-red-600"
                              : "text-neutral-400"
                        }`}
                      >
                        {cat.completionPercent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          done
                            ? "bg-emerald-500"
                            : running
                              ? "bg-red-600"
                              : "bg-neutral-200"
                        }`}
                        style={{ width: `${cat.completionPercent}%` }}
                      />
                    </div>

                    <p className="text-[11px] leading-snug text-neutral-400">
                      {cat.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Jadwal <span className="font-bold">{selectedWeek.name}</span>
                </h2>
                <span className="tabular-nums text-[11px] font-medium text-neutral-400">
                  Target {formatPercent(target)}
                </span>
              </div>

              {currentWeekPlan.length === 0 ? (
                <p className="mt-3 text-xs text-neutral-400">
                  Tidak ada jadwal pekerjaan tambahan pada minggu ini.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {currentWeekPlan.map((item) => (
                    <li
                      key={item.code}
                      className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 bg-neutral-50/70 px-3 py-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-100 text-[10px] font-bold text-amber-900">
                          {item.code}
                        </span>
                        <span className="truncate font-medium text-neutral-800">
                          {item.name}
                        </span>
                      </span>
                      <span className="tabular-nums shrink-0 font-semibold text-neutral-700">
                        +{formatPercent(item.weeklyWeight)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {nextWeekMeta && (
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5">
                <h2 className="text-sm font-semibold text-neutral-900">
                  Fokus Pengecekan ({nextWeekMeta.name})
                </h2>
                <p className="mt-0.5 text-[11px] text-neutral-400">
                  {nextWeekMeta.period} · Target{" "}
                  <strong className="font-semibold text-neutral-700">
                    {formatPercent(nextWeekMeta.targetPercent)}
                  </strong>
                </p>

                <ul className="mt-3 space-y-2">
                  {nextWeekPlan.map((item) => (
                    <li
                      key={item.code}
                      className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 bg-white px-3 py-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-neutral-100 text-[10px] font-bold text-neutral-700">
                          {item.code}
                        </span>
                        <span className="truncate font-medium text-neutral-700">
                          {item.name}
                        </span>
                      </span>
                      <span className="tabular-nums shrink-0 text-neutral-500">
                        +{formatPercent(item.weeklyWeight)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export type { WeekPhoto };
