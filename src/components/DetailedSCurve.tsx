"use client";

import { useMemo } from "react";
import { extractWeekNumber } from "@/lib/apps-script";
import {
  RODAMAS_BASELINE_SCHEDULE,
  RODAMAS_MONTH_GROUPS,
  RODAMAS_TOTAL_COST,
  RODAMAS_WORK_ITEMS,
} from "@/lib/rodamas-schedule";
import type { WeekSummary, WeeklyReport } from "@/types/project";

interface DetailedSCurveProps {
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

const WEEK_COUNT = RODAMAS_BASELINE_SCHEDULE.length; // 14

// Compact column widths so all 14 weeks + Ket/% scale fit cleanly on standard desktop screens
const COL_NO = 24;
const COL_NAME = 178;
const COL_COST = 92;
const COL_WEIGHT = 44;
const LEFT_COLS_WIDTH = COL_NO + COL_NAME + COL_COST + COL_WEIGHT; // 338px
const COL_WEEK = 46;
const WEEKS_AREA_WIDTH = COL_WEEK * WEEK_COUNT; // 644px
const COL_SCALE = 42;
const TOTAL_TABLE_WIDTH = LEFT_COLS_WIDTH + WEEKS_AREA_WIDTH + COL_SCALE; // 1024px
const ROW_HEIGHT = 28;
const MATRIX_HEIGHT = ROW_HEIGHT * RODAMAS_WORK_ITEMS.length; // 280px

export function DetailedSCurve({
  weeks,
  selectedWeekId,
  activeReport,
}: DetailedSCurveProps) {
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
    for (const base of RODAMAS_BASELINE_SCHEDULE) {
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
  }, [weeks, selectedWeekId, activeReport]);

  const planPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; value: number; week: number }> = [
      { x: 0, y: 100, value: 0, week: 0 },
    ];
    for (const s of weekStats) {
      const clamped = Math.min(100, Math.max(0, s.cumTarget));
      pts.push({
        x: (s.weekNumber / WEEK_COUNT) * 1400,
        y: 100 - clamped,
        value: s.cumTarget,
        week: s.weekNumber,
      });
    }
    return pts;
  }, [weekStats]);

  const actualPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; value: number; week: number }> = [];
    if (weekStats.some((s) => s.cumActual !== null)) {
      pts.push({ x: 0, y: 100, value: 0, week: 0 });
    }
    for (const s of weekStats) {
      if (s.cumActual === null) continue;
      const clamped = Math.min(100, Math.max(0, s.cumActual));
      pts.push({
        x: (s.weekNumber / WEEK_COUNT) * 1400,
        y: 100 - clamped,
        value: s.cumActual,
        week: s.weekNumber,
      });
    }
    return pts;
  }, [weekStats]);

  const planPolyline = planPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const actualPolyline = actualPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="space-y-2.5">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-neutral-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-5 border-t-2 border-dashed border-neutral-900" />
            Rencana (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-red-600" />
            Progress Berjalan (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 border border-neutral-300 bg-[#ffff00]" />
            Jadwal Bobot Mingguan
          </span>
        </div>
        <span className="text-[10px] text-neutral-400">
          Nilai Kontrak: Rp {fmtId(RODAMAS_TOTAL_COST)}
        </span>
      </div>

      {/* Time Schedule + Kurva-S Matrix */}
      <div className="overflow-x-auto rounded-lg border border-neutral-800 bg-white">
        <div
          style={{ width: `${TOTAL_TABLE_WIDTH}px` }}
          className="text-[10px] text-neutral-900"
        >
          {/* Header Rows */}
          <div className="flex border-b border-neutral-800 bg-[#00a8e8] font-bold text-neutral-950">
            <div
              style={{ width: COL_NO }}
              className="flex shrink-0 items-center justify-center border-r border-neutral-800 p-0.5"
            >
              NO
            </div>
            <div
              style={{ width: COL_NAME }}
              className="flex shrink-0 items-center justify-center border-r border-neutral-800 p-1 text-center"
            >
              URAIAN PEKERJAAN
            </div>
            <div
              style={{ width: COL_COST }}
              className="flex shrink-0 flex-col items-center justify-center border-r border-neutral-800 p-0.5 text-center leading-tight"
            >
              <span>NILAI</span>
              <span>PEKERJAAN</span>
              <span className="font-semibold">(Rp)</span>
            </div>
            <div
              style={{ width: COL_WEIGHT }}
              className="flex shrink-0 flex-col items-center justify-center border-r border-neutral-800 p-0.5 text-center leading-tight"
            >
              <span>BOBOT</span>
              <span>%</span>
            </div>

            {/* Right: Waktu Pelaksanaan */}
            <div style={{ width: WEEKS_AREA_WIDTH }} className="shrink-0 border-r border-neutral-800">
              <div className="border-b border-neutral-800 py-0.5 text-center text-[10px] tracking-wide">
                WAKTU PELAKSANAAN · 14 MINGGU
              </div>

              {/* Month Groups */}
              <div className="flex border-b border-neutral-800 text-[9px]">
                {RODAMAS_MONTH_GROUPS.map((m, idx) => (
                  <div
                    key={m.label}
                    style={{ width: m.colSpan * COL_WEEK }}
                    className={`shrink-0 py-0.5 text-center ${
                      idx < RODAMAS_MONTH_GROUPS.length - 1
                        ? "border-r border-neutral-800"
                        : ""
                    }`}
                  >
                    {m.label}
                  </div>
                ))}
              </div>

              {/* Week Numbers */}
              <div className="flex border-b border-neutral-800 text-[10px]">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-300 font-extrabold" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-800" : ""}`}
                  >
                    {w.weekNumber}
                  </div>
                ))}
              </div>

              {/* Start Dates */}
              <div className="flex border-b border-neutral-800 text-[8px] font-semibold">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-200 font-bold" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-800" : ""}`}
                  >
                    {w.startShort}
                  </div>
                ))}
              </div>

              {/* End Dates */}
              <div className="flex text-[8px] font-semibold">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-200 font-bold" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-800" : ""}`}
                  >
                    {w.endShort}
                  </div>
                ))}
              </div>
            </div>

            {/* Far Right: Ket / Skala % */}
            <div
              style={{ width: COL_SCALE }}
              className="flex shrink-0 flex-col items-center justify-center p-0.5 text-center text-[9px] leading-tight"
            >
              <span>SKALA</span>
              <span>(%)</span>
            </div>
          </div>

          {/* Matrix Body (A–J) + Overlaid Kurva-S + Right Scale */}
          <div className="flex border-b border-neutral-800">
            {/* Left Columns (A–J) */}
            <div style={{ width: LEFT_COLS_WIDTH }} className="shrink-0">
              {RODAMAS_WORK_ITEMS.map((item, rowIdx) => (
                <div
                  key={item.code}
                  style={{ height: ROW_HEIGHT }}
                  className={`flex ${
                    rowIdx < RODAMAS_WORK_ITEMS.length - 1
                      ? "border-b border-neutral-300"
                      : ""
                  }`}
                >
                  <div
                    style={{ width: COL_NO }}
                    className="flex shrink-0 items-center justify-center border-r border-neutral-800 font-semibold"
                  >
                    {item.code}
                  </div>
                  <div
                    style={{ width: COL_NAME }}
                    className="flex shrink-0 items-center border-r border-neutral-800 px-1.5 text-[9.5px] leading-tight font-medium"
                    title={item.name}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{ width: COL_COST }}
                    className="tabular-nums flex shrink-0 items-center justify-end border-r border-neutral-800 px-1 text-[9.5px] font-medium"
                  >
                    {fmtCost(item.cost)}
                  </div>
                  <div
                    style={{ width: COL_WEIGHT }}
                    className="tabular-nums flex shrink-0 items-center justify-end border-r border-neutral-800 px-1 text-[9.5px] font-semibold"
                  >
                    {item.weight !== null ? fmtId(item.weight) : ""}
                  </div>
                </div>
              ))}
            </div>

            {/* Right 14-Week Schedule Matrix with Kurva-S SVG Overlay */}
            <div
              style={{ width: WEEKS_AREA_WIDTH, height: MATRIX_HEIGHT }}
              className="relative shrink-0 overflow-visible border-r border-neutral-800"
            >
              {/* Underlying Grid Cells */}
              {RODAMAS_WORK_ITEMS.map((item, rowIdx) => (
                <div
                  key={item.code}
                  style={{ height: ROW_HEIGHT }}
                  className={`flex ${
                    rowIdx < RODAMAS_WORK_ITEMS.length - 1
                      ? "border-b border-neutral-300"
                      : ""
                  }`}
                >
                  {weekStats.map((w, colIdx) => {
                    const cellWeight = item.schedule[w.weekNumber];
                    return (
                      <div
                        key={w.weekNumber}
                        style={{ width: COL_WEEK }}
                        className={`tabular-nums flex shrink-0 items-center justify-center text-[9.5px] font-medium ${
                          cellWeight !== undefined
                            ? "bg-[#ffff00] text-neutral-950"
                            : w.isSelected
                              ? "bg-amber-50/70"
                              : ""
                        } ${
                          colIdx < WEEK_COUNT - 1
                            ? "border-r border-neutral-300"
                            : ""
                        }`}
                      >
                        {cellWeight !== undefined ? fmtId(cellWeight) : ""}
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* Subtle horizontal 25% / 50% / 75% reference guide lines */}
              {[25, 50, 75].map((pct) => (
                <div
                  key={pct}
                  style={{ bottom: `${pct}%` }}
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-neutral-400/35"
                />
              ))}

              {/* Overlaid Kurva-S Lines */}
              <svg
                viewBox="0 0 1400 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                {/* Rencana: Garis Hitam Putus-putus */}
                <polyline
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2.2"
                  strokeDasharray="9 5"
                  vectorEffect="non-scaling-stroke"
                  points={planPolyline}
                />

                {/* Progress Berjalan / Realisasi: Garis Merah Solid */}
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

              {/* Plan Dots */}
              {planPoints.slice(1).map((pt) => (
                <div
                  key={`plan-dot-${pt.week}`}
                  style={{
                    left: `${(pt.week / WEEK_COUNT) * 100}%`,
                    bottom: `${Math.min(100, Math.max(0, pt.value))}%`,
                  }}
                  title={`Rencana Minggu ${pt.week}: ${fmtId(pt.value)}%`}
                  className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full border border-white bg-neutral-900"
                />
              ))}

              {/* Actual Dots + Red Value Boxes */}
              {actualPoints.map((pt) => (
                <div
                  key={`act-dot-${pt.week}`}
                  style={{
                    left: `${(pt.week / WEEK_COUNT) * 100}%`,
                    bottom: `${Math.min(100, Math.max(0, pt.value))}%`,
                  }}
                  className="pointer-events-none absolute z-10"
                >
                  <span className="absolute bottom-0 left-0 h-2.5 w-2.5 -translate-x-1/2 translate-y-1/2 rounded-full border border-white bg-red-600 shadow-xs" />
                  <span
                    className={`tabular-nums absolute whitespace-nowrap rounded-[2px] border border-red-600 bg-white/95 px-1 py-px text-[8.5px] font-bold leading-none text-red-700 shadow-xs ${
                      pt.week === 0
                        ? "bottom-2.5 left-1"
                        : "bottom-3 left-0 -translate-x-1/2"
                    }`}
                  >
                    {pt.week === 0 ? "0" : fmtId(pt.value)}
                  </span>
                </div>
              ))}
            </div>

            {/* Right Y-Axis Scale Column (0%–100%) */}
            <div
              style={{ width: COL_SCALE, height: MATRIX_HEIGHT }}
              className="relative shrink-0 bg-neutral-50/60 text-[8.5px] font-semibold text-neutral-500"
            >
              {[100, 75, 50, 25, 0].map((pct) => (
                <span
                  key={pct}
                  style={{
                    bottom: `${pct}%`,
                  }}
                  className={`tabular-nums absolute right-1.5 leading-none ${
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

          {/* Total Row */}
          <div className="flex border-b border-neutral-800 bg-neutral-50 font-bold">
            <div
              style={{ width: COL_NO + COL_NAME }}
              className="shrink-0 border-r border-neutral-800 px-2 py-1 text-right"
            >
              JUMLAH
            </div>
            <div
              style={{ width: COL_COST }}
              className="tabular-nums shrink-0 border-r border-neutral-800 px-1 py-1 text-right text-[9.5px]"
            >
              {fmtId(RODAMAS_TOTAL_COST)}
            </div>
            <div
              style={{ width: COL_WEIGHT }}
              className="tabular-nums shrink-0 border-r border-neutral-800 px-1 py-1 text-right text-[9.5px]"
            >
              100,00
            </div>
            <div
              style={{ width: WEEKS_AREA_WIDTH }}
              className="shrink-0 border-r border-neutral-800"
            />
            <div style={{ width: COL_SCALE }} className="shrink-0" />
          </div>

          {/* RENCANA Rows */}
          <div className="flex border-b border-neutral-300">
            <div
              style={{ width: 92 }}
              className="flex shrink-0 items-center justify-center border-r border-neutral-800 px-1 py-1 font-bold"
            >
              RENCANA
            </div>
            <div
              style={{ width: LEFT_COLS_WIDTH - 92 }}
              className="shrink-0 border-r border-neutral-800 text-[9px]"
            >
              <div className="border-b border-neutral-300 px-1.5 py-0.5">
                Kemajuan Fisik Minggu ini
              </div>
              <div className="px-1.5 py-0.5 font-semibold">
                Kumulatif s.d. Minggu ini
              </div>
            </div>
            <div
              style={{ width: WEEKS_AREA_WIDTH }}
              className="shrink-0 border-r border-neutral-800 text-[9px]"
            >
              <div className="flex border-b border-neutral-300">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`tabular-nums shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-50/80" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-300" : ""}`}
                  >
                    {fmtId(w.weeklyTarget)}
                  </div>
                ))}
              </div>
              <div className="flex font-semibold">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`tabular-nums shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-50/80 font-bold" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-300" : ""}`}
                  >
                    {fmtId(w.cumTarget)}
                  </div>
                ))}
              </div>
            </div>
            <div
              style={{ width: COL_SCALE }}
              className="flex shrink-0 items-center justify-center text-[8.5px] font-medium text-neutral-500"
            >
              Renc.
            </div>
          </div>

          {/* REALISASI Rows */}
          <div className="flex border-b border-neutral-300">
            <div
              style={{ width: 92 }}
              className="flex shrink-0 items-center justify-center border-r border-neutral-800 px-1 py-1 font-bold text-red-600"
            >
              REALISASI
            </div>
            <div
              style={{ width: LEFT_COLS_WIDTH - 92 }}
              className="shrink-0 border-r border-neutral-800 text-[9px]"
            >
              <div className="border-b border-neutral-300 px-1.5 py-0.5">
                Kemajuan Fisik Minggu ini
              </div>
              <div className="px-1.5 py-0.5 font-semibold text-red-700">
                Kumulatif s.d. Minggu ini
              </div>
            </div>
            <div
              style={{ width: WEEKS_AREA_WIDTH }}
              className="shrink-0 border-r border-neutral-800 text-[9px]"
            >
              <div className="flex border-b border-neutral-300">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`tabular-nums shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-50/80" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-300" : ""}`}
                  >
                    {w.weeklyActual !== null ? fmtId(w.weeklyActual) : ""}
                  </div>
                ))}
              </div>
              <div className="flex font-bold text-red-600">
                {weekStats.map((w, idx) => (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`tabular-nums shrink-0 py-0.5 text-center ${
                      w.isSelected ? "bg-amber-50/80" : ""
                    } ${idx < WEEK_COUNT - 1 ? "border-r border-neutral-300" : ""}`}
                  >
                    {w.cumActual !== null ? fmtId(w.cumActual) : ""}
                  </div>
                ))}
              </div>
            </div>
            <div
              style={{ width: COL_SCALE }}
              className="flex shrink-0 items-center justify-center text-[8.5px] font-medium text-red-600"
            >
              Real.
            </div>
          </div>

          {/* DEVIASI Row */}
          <div className="flex bg-neutral-50/70">
            <div
              style={{ width: LEFT_COLS_WIDTH }}
              className="shrink-0 border-r border-neutral-800 px-2 py-1 text-center font-bold"
            >
              DEVIASI ( + / - )
            </div>
            <div
              style={{ width: WEEKS_AREA_WIDTH }}
              className="flex shrink-0 border-r border-neutral-800 text-[9px]"
            >
              {weekStats.map((w, idx) => {
                const pos = w.deviation !== null && w.deviation >= 0;
                return (
                  <div
                    key={w.weekNumber}
                    style={{ width: COL_WEEK }}
                    className={`tabular-nums shrink-0 py-1 text-center font-semibold ${
                      w.deviation === null
                        ? ""
                        : pos
                          ? "text-emerald-700"
                          : "text-red-600"
                    } ${w.isSelected ? "bg-amber-50/80" : ""} ${
                      idx < WEEK_COUNT - 1 ? "border-r border-neutral-300" : ""
                    }`}
                  >
                    {w.deviation !== null
                      ? `${w.deviation > 0 ? "+" : ""}${fmtId(w.deviation)}`
                      : ""}
                  </div>
                );
              })}
            </div>
            <div style={{ width: COL_SCALE }} className="shrink-0" />
          </div>
        </div>
      </div>

      <p className="text-[11px] text-neutral-400">
        Pada layar kecil/HP, geser tabel ke samping untuk melihat seluruh Minggu 1–14.
      </p>
    </div>
  );
}
