"use client";

import { useMemo, useState } from "react";
import { Minimize2, Maximize2 } from "lucide-react";
import { extractWeekNumber } from "@/lib/apps-script";
import { formatDateID } from "@/lib/format";
import type { ProjectScheduleConfig } from "@/lib/project-schedules";
import type { WeekSummary, WeeklyReport } from "@/types/project";

interface DetailedSCurveProps {
  config: ProjectScheduleConfig;
  weeks: WeekSummary[];
  selectedWeekId: string;
  activeReport: WeeklyReport | null;
}

function fmtId(value: number, decimals = 2): string {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtCost(value: number | null): string {
  if (value === null) return "";
  return fmtId(value, 2);
}

export function DetailedSCurve({
  config,
  weeks,
  selectedWeekId,
  activeReport,
}: DetailedSCurveProps) {
  const hasSubItems = Boolean(config.detailedRows && config.detailedRows.length > 0);
  const [detailLevel, setDetailLevel] = useState<"full" | "summary">(
    hasSubItems ? "full" : "summary"
  );
  const [hoveredPoint, setHoveredPoint] = useState<{
    week: number;
    target: number;
    actual: number | null;
    period: string;
  } | null>(null);
  const [compactMobile, setCompactMobile] = useState(false);

  const rowsToRender =
    hasSubItems && detailLevel === "full"
      ? config.detailedRows!
      : config.workItems;
  const weightDecimals =
    hasSubItems && detailLevel === "full" ? config.weightDecimals ?? 2 : 2;

  const weekCount = config.baseline.length;
  const rowHeight = rowsToRender.length > 20 ? 24 : rowsToRender.length <= 5 ? 44 : 28;
  const matrixHeight = rowHeight * rowsToRender.length;
  const viewBoxWidth = weekCount * 100;

  // Fluid widths via percentage / minmax so ALL 12-14 weeks + Scale fit on desktop without clipping
  const gridTemplate = `24px minmax(150px, 1.85fr) minmax(86px, 0.9fr) 48px repeat(${weekCount}, minmax(36px, 1fr)) 36px`;

  const weekStats = useMemo(() => {
    const byNum = new Map<
      number,
      { target: number; actual: number; hasActual: boolean }
    >();

    for (const w of weeks) {
      const num = extractWeekNumber(w.name);
      if (num === Number.MAX_SAFE_INTEGER) continue;
      const source = w.id === selectedWeekId && activeReport ? activeReport : w.report;
      byNum.set(num, {
        target: source?.rencana_persen ?? 0,
        actual: source?.realisasi_persen ?? 0,
        hasActual: Boolean(source),
      });
    }

    const rows = [];
    let prevActual = 0;
    for (const base of config.baseline) {
      const rec = byNum.get(base.weekNumber);
      const cumTarget = rec ? rec.target : base.targetPercent;
      const cumActual = rec && rec.hasActual ? rec.actual : null;
      const weeklyActual =
        cumActual !== null ? Number((cumActual - prevActual).toFixed(2)) : null;
      if (cumActual !== null) prevActual = cumActual;
      const deviation =
        cumActual !== null ? Number((cumActual - cumTarget).toFixed(2)) : null;

      rows.push({
        ...base,
        cumTarget,
        cumActual,
        weeklyActual,
        deviation,
        isSelected:
          weeks.find((w) => extractWeekNumber(w.name) === base.weekNumber)?.id ===
          selectedWeekId,
      });
    }
    return rows;
  }, [config.baseline, weeks, selectedWeekId, activeReport]);

  const planPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; value: number; week: number; period: string }> = [
      { x: 0, y: 100, value: 0, week: 0, period: "Mulai" },
    ];
    for (const s of weekStats) {
      const clamped = Math.min(100, Math.max(0, s.cumTarget));
      pts.push({
        x: (s.weekNumber / weekCount) * viewBoxWidth,
        y: 100 - clamped,
        value: s.cumTarget,
        week: s.weekNumber,
        period: s.period,
      });
    }
    return pts;
  }, [weekStats, weekCount, viewBoxWidth]);

  const actualPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; value: number; week: number }> = [];
    if (weekStats.some((s) => s.cumActual !== null)) {
      pts.push({ x: 0, y: 100, value: 0, week: 0 });
    }
    for (const s of weekStats) {
      if (s.cumActual === null) continue;
      const clamped = Math.min(100, Math.max(0, s.cumActual));
      pts.push({
        x: (s.weekNumber / weekCount) * viewBoxWidth,
        y: 100 - clamped,
        value: s.cumActual,
        week: s.weekNumber,
      });
    }
    return pts;
  }, [weekStats, weekCount, viewBoxWidth]);

  const planPolyline = planPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const actualPolyline = actualPoints.map((p) => `${p.x},${p.y}`).join(" ");

  const selectedStat = weekStats.find((w) => w.isSelected) ?? null;
  const activeReportDate = formatDateID(activeReport?.updated_at ?? "");

  return (
    <div className="space-y-2.5">
      {/* Print-only Formal Report Header */}
      <div className="hidden border-b border-neutral-900 pb-2 print:block">
        <h3 className="text-sm font-bold uppercase tracking-wide text-neutral-900">
          Time Schedule &amp; Kurva-S — {config.fullName}
        </h3>
        <div className="mt-1 flex flex-wrap gap-4 text-[10px] text-neutral-700">
          <span>Nilai Kontrak: Rp {fmtId(config.totalCost)}</span>
          <span>Durasi: {weekCount} Minggu</span>
          {selectedStat && (
            <>
              <span>
                Minggu Berjalan: {selectedStat.name}
                {activeReportDate ? ` (${activeReportDate})` : ""}
              </span>
              <span>Rencana: {fmtId(selectedStat.cumTarget)}%</span>
              {selectedStat.cumActual !== null && (
                <span>Capaian: {fmtId(selectedStat.cumActual)}%</span>
              )}
              {selectedStat.deviation !== null && (
                <span>
                  Deviasi: {selectedStat.deviation > 0 ? "+" : ""}
                  {fmtId(selectedStat.deviation)}%
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Toolbar: Legend + Sub-item Toggle + Mobile Compact Toggle */}
      <div className="flex flex-col gap-2 text-[11px] font-medium text-neutral-600 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-5 border-t-2 border-dashed border-neutral-900" />
            Rencana (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-red-600" />
            Capaian (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 border border-neutral-300 bg-[#ffff00]" />
            Jadwal Bobot
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {hasSubItems && (
            <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
              <button
                type="button"
                onClick={() => setDetailLevel("full")}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  detailLevel === "full"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                Rinci (37 Item)
              </button>
              <button
                type="button"
                onClick={() => setDetailLevel("summary")}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  detailLevel === "summary"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                Ringkas (A–D)
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCompactMobile((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 sm:hidden"
          >
            {compactMobile ? (
              <>
                <Maximize2 className="h-3 w-3" />
                <span>Ukuran Normal</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-3 w-3" />
                <span>Perkecil</span>
              </>
            )}
          </button>

          <span className="hidden text-[10px] text-neutral-400 md:inline">
            Nilai Kontrak: Rp {fmtId(config.totalCost)}
          </span>
        </div>
      </div>

      {/* Live Hover Info Bar (Desktop) */}
      <div className="hidden min-h-6 items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50/70 px-3 py-1 text-[11px] text-neutral-600 print:hidden sm:flex">
        {hoveredPoint ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-neutral-900">
              Minggu {hoveredPoint.week} ({hoveredPoint.period})
            </span>
            <span className="tabular-nums">
              Rencana: <strong>{fmtId(hoveredPoint.target)}%</strong>
            </span>
            {hoveredPoint.actual !== null && (
              <>
                <span className="tabular-nums text-red-600">
                  Capaian: <strong>{fmtId(hoveredPoint.actual)}%</strong>
                </span>
                <span
                  className={`tabular-nums font-semibold ${
                    hoveredPoint.actual >= hoveredPoint.target
                      ? "text-emerald-700"
                      : "text-red-600"
                  }`}
                >
                  Deviasi:{" "}
                  {hoveredPoint.actual - hoveredPoint.target > 0 ? "+" : ""}
                  {fmtId(hoveredPoint.actual - hoveredPoint.target)}%
                </span>
              </>
            )}
          </div>
        ) : (
          <span className="text-neutral-400">
            Arahkan kursor ke titik minggu untuk melihat rincian Rencana vs Capaian.
          </span>
        )}
        <span className="text-[10px] text-neutral-400">
          {config.fullName}
        </span>
      </div>

      {/* Fluid Responsive Time Schedule + Kurva-S Matrix */}
      <div
        className={`overflow-x-auto rounded-lg border border-neutral-800 bg-white ${
          compactMobile ? "sm:overflow-x-auto" : ""
        }`}
      >
        <div
          style={{
            minWidth: compactMobile ? "640px" : "880px",
            zoom: compactMobile ? 0.52 : undefined,
          }}
          className="w-full text-[10px] text-neutral-900"
        >
          {/* Header Grid */}
          <div
            style={{ gridTemplateColumns: gridTemplate }}
            className="grid border-b border-neutral-800 bg-[#00a8e8] font-bold text-neutral-950"
          >
            {/* Sticky Left: NO + URAIAN */}
            <div
              style={{ left: 0 }}
              className="sticky z-30 row-span-5 flex items-center justify-center border-r border-neutral-800 bg-[#00a8e8] p-0.5 text-[9px]"
            >
              NO
            </div>
            <div
              style={{ left: 24 }}
              className="sticky z-30 row-span-5 flex items-center justify-center border-r border-neutral-800 bg-[#00a8e8] p-1 text-center text-[9.5px]"
            >
              URAIAN PEKERJAAN
            </div>

            <div className="row-span-5 flex flex-col items-center justify-center border-r border-neutral-800 p-0.5 text-center text-[9px] leading-tight">
              <span>NILAI</span>
              <span>PEKERJAAN</span>
              <span className="font-semibold">(Rp)</span>
            </div>
            <div className="row-span-5 flex flex-col items-center justify-center border-r border-neutral-800 p-0.5 text-center text-[9px] leading-tight">
              <span>BOBOT</span>
              <span>%</span>
            </div>

            {/* Row 1: Waktu Pelaksanaan */}
            <div
              style={{ gridColumn: `span ${weekCount} / span ${weekCount}` }}
              className="border-r border-b border-neutral-800 py-0.5 text-center text-[10px] tracking-wide"
            >
              WAKTU PELAKSANAAN · {weekCount} MINGGU
            </div>
            <div className="row-span-5 flex flex-col items-center justify-center p-0.5 text-center text-[8.5px] leading-tight">
              <span>SKALA</span>
              <span>(%)</span>
            </div>

            {/* Row 2: Month Groups */}
            {config.monthGroups.map((m, idx) => (
              <div
                key={m.label}
                style={{ gridColumn: `span ${m.colSpan} / span ${m.colSpan}` }}
                className={`border-b border-neutral-800 py-0.5 text-center text-[9px] ${
                  idx < config.monthGroups.length - 1
                    ? "border-r border-neutral-800"
                    : "border-r border-neutral-800"
                }`}
              >
                {m.label}
              </div>
            ))}

            {/* Row 3: Week Numbers */}
            {weekStats.map((w) => (
              <div
                key={`wn-${w.weekNumber}`}
                className={`border-r border-b border-neutral-800 py-0.5 text-center text-[9.5px] ${
                  w.isSelected ? "bg-amber-300 font-extrabold" : ""
                }`}
              >
                {w.weekNumber}
              </div>
            ))}

            {/* Row 4: Start Short */}
            {weekStats.map((w) => (
              <div
                key={`ws-${w.weekNumber}`}
                className={`border-r border-b border-neutral-800 py-0.5 text-center text-[7.5px] font-semibold ${
                  w.isSelected ? "bg-amber-200 font-bold" : ""
                }`}
              >
                {w.startShort}
              </div>
            ))}

            {/* Row 5: End Short */}
            {weekStats.map((w) => (
              <div
                key={`we-${w.weekNumber}`}
                className={`border-r border-neutral-800 py-0.5 text-center text-[7.5px] font-semibold ${
                  w.isSelected ? "bg-amber-200 font-bold" : ""
                }`}
              >
                {w.endShort}
              </div>
            ))}
          </div>

          {/* Matrix Body + Overlaid Kurva-S */}
          <div className="relative border-b border-neutral-800">
            <div
              style={{
                gridTemplateColumns: gridTemplate,
              }}
              className="grid"
            >
              {/* Left 4 columns rendered per row */}
              {rowsToRender.map((item, rowIdx) => {
                const isLast = rowIdx === rowsToRender.length - 1;
                const rowBorder = !isLast
                  ? item.isGroup
                    ? "border-b border-neutral-400"
                    : "border-b border-neutral-200"
                  : "";
                const bg = item.isGroup ? "bg-neutral-100" : "bg-white";

                return (
                  <div
                    key={`row-${item.code}-${item.name}-${rowIdx}`}
                    className="contents"
                  >
                    <div
                      style={{ height: rowHeight, left: 0 }}
                      className={`sticky z-20 flex items-center justify-center border-r border-neutral-800 text-[9px] ${bg} ${rowBorder} ${
                        item.isGroup
                          ? "font-extrabold text-neutral-950"
                          : "font-medium text-neutral-600"
                      }`}
                    >
                      {item.code}
                    </div>
                    <div
                      style={{ height: rowHeight, left: 24 }}
                      title={item.name}
                      className={`sticky z-20 flex items-center truncate border-r border-neutral-800 px-1.5 text-[9px] leading-tight ${bg} ${rowBorder} ${
                        item.isGroup
                          ? "font-bold tracking-wide text-neutral-950"
                          : "font-medium text-neutral-900"
                      }`}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{ height: rowHeight }}
                      className={`tabular-nums flex items-center justify-end border-r border-neutral-800 px-1 text-[8.5px] ${bg} ${rowBorder} ${
                        item.isGroup ? "font-bold" : "font-medium"
                      }`}
                    >
                      {fmtCost(item.cost)}
                    </div>
                    <div
                      style={{ height: rowHeight }}
                      className={`tabular-nums flex items-center justify-end border-r border-neutral-800 px-1 text-[8.5px] ${bg} ${rowBorder} ${
                        item.isGroup ? "font-bold" : "font-semibold"
                      }`}
                    >
                      {item.weight !== null
                        ? fmtId(item.weight, weightDecimals)
                        : ""}
                    </div>

                    {/* Weekly Cells */}
                    {weekStats.map((w, colIdx) => {
                      const cellWeight = item.schedule[w.weekNumber];
                      return (
                        <div
                          key={`c-${rowIdx}-${w.weekNumber}`}
                          style={{ height: rowHeight }}
                          className={`tabular-nums flex items-center justify-center text-[8px] font-medium ${rowBorder} ${
                            cellWeight !== undefined
                              ? "bg-[#ffff00] text-neutral-950"
                              : item.isGroup
                                ? "bg-neutral-100"
                                : w.isSelected
                                  ? "bg-amber-50/70"
                                  : "bg-white"
                          } ${
                            colIdx < weekCount - 1
                              ? "border-r border-neutral-300/80"
                              : "border-r border-neutral-800"
                          }`}
                        >
                          {cellWeight !== undefined ? (
                            <span className="rounded-[2px] bg-[#ffff00]/80 px-0.5 leading-none">
                              {fmtId(cellWeight, weightDecimals)}
                            </span>
                          ) : (
                            ""
                          )}
                        </div>
                      );
                    })}

                    {/* Scale cell placeholder (real scale ticks overlay cleanly on far right) */}
                    <div
                      style={{ height: rowHeight }}
                      className={`bg-neutral-50/60 ${rowBorder}`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Kurva-S Overlay aligned precisely over the 12/14 week columns */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: gridTemplate,
                height: matrixHeight,
              }}
              className="pointer-events-none absolute inset-0 z-10"
            >
              <div className="col-span-4" />
              <div
                style={{
                  gridColumn: `span ${weekCount} / span ${weekCount}`,
                  height: matrixHeight,
                }}
                className="relative overflow-visible"
              >
                {/* Guide lines 25/50/75 */}
                {[25, 50, 75].map((pct) => (
                  <div
                    key={pct}
                    style={{ bottom: `${pct}%` }}
                    className="absolute inset-x-0 border-t border-dashed border-neutral-400/40"
                  />
                ))}

                {/* SVG Polylines */}
                <svg
                  viewBox={`0 0 ${viewBoxWidth} 100`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <polyline
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2.1"
                    strokeDasharray="8 5"
                    vectorEffect="non-scaling-stroke"
                    points={planPolyline}
                  />
                  {actualPoints.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      points={actualPolyline}
                    />
                  )}
                </svg>

                {/* Plan Dots (interactive hover) */}
                {planPoints.slice(1).map((pt) => {
                  const stat = weekStats[pt.week - 1];
                  return (
                    <button
                      key={`pd-${pt.week}`}
                      type="button"
                      onMouseEnter={() =>
                        setHoveredPoint({
                          week: pt.week,
                          target: pt.value,
                          actual: stat?.cumActual ?? null,
                          period: pt.period,
                        })
                      }
                      onMouseLeave={() => setHoveredPoint(null)}
                      style={{
                        left: `${(pt.week / weekCount) * 100}%`,
                        bottom: `${Math.min(100, Math.max(0, pt.value))}%`,
                      }}
                      title={`Rencana Minggu ${pt.week}: ${fmtId(pt.value)}%`}
                      className="pointer-events-auto absolute h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-transparent focus:outline-none"
                    >
                      <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-neutral-900" />
                    </button>
                  );
                })}

                {/* Label 100% di ujung kanan garis rencana */}
                <span
                  style={{ right: "2px", top: "4px" }}
                  className="tabular-nums absolute rounded-[2px] border border-neutral-800 bg-white/95 px-1 py-px text-[8px] font-bold leading-none text-neutral-900"
                >
                  100%
                </span>

                {/* Actual Dots + Red Callout Boxes */}
                {actualPoints.map((pt) => {
                  const stat = pt.week > 0 ? weekStats[pt.week - 1] : null;
                  return (
                    <div
                      key={`ad-${pt.week}`}
                      style={{
                        left: `${(pt.week / weekCount) * 100}%`,
                        bottom: `${Math.min(100, Math.max(0, pt.value))}%`,
                      }}
                      onMouseEnter={() =>
                        stat &&
                        setHoveredPoint({
                          week: pt.week,
                          target: stat.cumTarget,
                          actual: pt.value,
                          period: stat.period,
                        })
                      }
                      onMouseLeave={() => setHoveredPoint(null)}
                      className="pointer-events-auto absolute z-10"
                    >
                      <span className="absolute bottom-0 left-0 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border border-white bg-red-600 shadow-xs" />
                      <span
                        className={`tabular-nums absolute whitespace-nowrap rounded-[2px] border border-red-600 bg-white/95 px-1 py-px text-[8px] font-bold leading-none text-red-700 shadow-xs ${
                          pt.week === 0
                            ? "bottom-2.5 left-1"
                            : "bottom-3 left-0 -translate-x-1/2"
                        }`}
                      >
                        {pt.week === 0 ? "0" : fmtId(pt.value)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Scale Axis Labels (0%–100%) */}
              <div className="relative h-full">
                {[100, 75, 50, 25, 0].map((pct) => (
                  <span
                    key={pct}
                    style={{ bottom: `${pct}%` }}
                    className={`tabular-nums absolute right-1 text-[8px] font-semibold leading-none text-neutral-500 ${
                      pct === 100
                        ? "translate-y-full pt-0.5"
                        : pct === 0
                          ? "-translate-y-0.5"
                          : "translate-y-1/2"
                    }`}
                  >
                    {pct}%
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Rows (Total, Rencana, Capaian, Deviasi) */}
          <div
            style={{ gridTemplateColumns: gridTemplate }}
            className="grid bg-white"
          >
            {/* JUMLAH */}
            <div
              style={{ left: 0 }}
              className="sticky z-20 col-span-2 flex items-center justify-end border-r border-b border-neutral-800 bg-neutral-50 px-2 py-1 text-[9.5px] font-bold"
            >
              JUMLAH
            </div>
            <div className="tabular-nums flex items-center justify-end border-r border-b border-neutral-800 bg-neutral-50 px-1 py-1 text-[8.5px] font-bold">
              {fmtId(config.totalCost)}
            </div>
            <div className="tabular-nums flex items-center justify-end border-r border-b border-neutral-800 bg-neutral-50 px-1 py-1 text-[8.5px] font-bold">
              100,00
            </div>
            <div
              style={{ gridColumn: `span ${weekCount + 1} / span ${weekCount + 1}` }}
              className="border-b border-neutral-800 bg-neutral-50"
            />

            {/* RENCANA Mingguan */}
            <div
              style={{ left: 0 }}
              className="sticky z-20 col-span-2 row-span-2 flex items-center justify-center border-r border-b border-neutral-300 bg-white px-2 py-1 text-[9.5px] font-bold"
            >
              RENCANA
            </div>
            <div className="col-span-2 border-r border-b border-neutral-200 px-1.5 py-0.5 text-[8.5px]">
              Minggu ini
            </div>
            {weekStats.map((w) => (
              <div
                key={`rw-${w.weekNumber}`}
                className={`tabular-nums border-r border-b border-neutral-200 py-0.5 text-center text-[8.5px] ${
                  w.isSelected ? "bg-amber-50/80" : ""
                }`}
              >
                {fmtId(w.weeklyTarget)}
              </div>
            ))}
            <div className="flex items-center justify-center border-b border-neutral-200 text-[8px] text-neutral-500">
              Renc.
            </div>

            {/* RENCANA Kumulatif */}
            <div className="col-span-2 border-r border-b border-neutral-300 px-1.5 py-0.5 text-[8.5px] font-semibold">
              Kumulatif
            </div>
            {weekStats.map((w) => (
              <div
                key={`rc-${w.weekNumber}`}
                className={`tabular-nums border-r border-b border-neutral-300 py-0.5 text-center text-[8.5px] font-semibold ${
                  w.isSelected ? "bg-amber-50/80 font-bold" : ""
                }`}
              >
                {fmtId(w.cumTarget)}
              </div>
            ))}
            <div className="flex items-center justify-center border-b border-neutral-300 text-[8px] font-semibold text-neutral-500">
              %
            </div>

            {/* CAPAIAN Mingguan */}
            <div
              style={{ left: 0 }}
              className="sticky z-20 col-span-2 row-span-2 flex items-center justify-center border-r border-b border-neutral-300 bg-white px-2 py-1 text-[9.5px] font-bold text-red-600"
            >
              CAPAIAN
            </div>
            <div className="col-span-2 border-r border-b border-neutral-200 px-1.5 py-0.5 text-[8.5px]">
              Minggu ini
            </div>
            {weekStats.map((w) => (
              <div
                key={`cw-${w.weekNumber}`}
                className={`tabular-nums border-r border-b border-neutral-200 py-0.5 text-center text-[8.5px] ${
                  w.isSelected ? "bg-amber-50/80" : ""
                }`}
              >
                {w.weeklyActual !== null ? fmtId(w.weeklyActual) : ""}
              </div>
            ))}
            <div className="flex items-center justify-center border-b border-neutral-200 text-[8px] text-red-600">
              Cap.
            </div>

            {/* CAPAIAN Kumulatif */}
            <div className="col-span-2 border-r border-b border-neutral-300 px-1.5 py-0.5 text-[8.5px] font-semibold text-red-700">
              Kumulatif
            </div>
            {weekStats.map((w) => (
              <div
                key={`cc-${w.weekNumber}`}
                className={`tabular-nums border-r border-b border-neutral-300 py-0.5 text-center text-[8.5px] font-bold text-red-600 ${
                  w.isSelected ? "bg-amber-50/80" : ""
                }`}
              >
                {w.cumActual !== null ? fmtId(w.cumActual) : ""}
              </div>
            ))}
            <div className="flex items-center justify-center border-b border-neutral-300 text-[8px] font-semibold text-red-600">
              %
            </div>

            {/* DEVIASI */}
            <div
              style={{ left: 0 }}
              className="sticky z-20 col-span-4 flex items-center justify-center border-r border-neutral-800 bg-neutral-50 px-2 py-1 text-[9px] font-bold"
            >
              DEVIASI ( + / - )
            </div>
            {weekStats.map((w) => {
              const pos = w.deviation !== null && w.deviation >= 0;
              return (
                <div
                  key={`dv-${w.weekNumber}`}
                  className={`tabular-nums border-r border-neutral-200 bg-neutral-50/70 py-1 text-center text-[8.5px] font-semibold ${
                    w.deviation === null
                      ? ""
                      : pos
                        ? "text-emerald-700"
                        : "text-red-600"
                  } ${w.isSelected ? "bg-amber-50/80" : ""}`}
                >
                  {w.deviation !== null
                    ? `${w.deviation > 0 ? "+" : ""}${fmtId(w.deviation)}`
                    : ""}
                </div>
              );
            })}
            <div className="bg-neutral-50/70" />
          </div>
        </div>
      </div>

      <p className="text-[11px] text-neutral-400 print:hidden">
        Di HP, kolom <strong>NO &amp; URAIAN</strong> tetap terkunci saat tabel digeser ke samping. Tekan <strong>Perkecil</strong> untuk melihat keseluruhan minggu.
      </p>
    </div>
  );
}
