"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Printer } from "lucide-react";
import { extractWeekNumber } from "@/lib/apps-script";
import { formatDateID, formatDeviation, formatPercent } from "@/lib/format";
import { getProjectScheduleConfig } from "@/lib/project-schedules";
import { DetailedSCurve } from "@/components/DetailedSCurve";
import type { WeekSummary, WeeklyReport } from "@/types/project";

interface SCurveChartProps {
  projectName: string;
  weeks: WeekSummary[];
  selectedWeekId: string;
  selectedWeekName: string;
  activeReport: WeeklyReport | null;
  defaultMode?: "detailed" | "simple";
  compact?: boolean;
  showPrintButton?: boolean;
}

interface ChartPoint {
  key: string;
  minggu: string;
  shortLabel: string;
  tanggal: string;
  target: number;
  nyata: number | null;
  deviasi: number | null;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartPoint }>;
}

function SCurveTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const hasActual = point.nyata !== null;
  const isOnTrack = hasActual ? point.nyata! >= point.target : true;

  return (
    <div className="min-w-[190px] rounded-xl border border-neutral-200 bg-white p-3 shadow-sm">
      <p className="mb-2 border-b border-neutral-100 pb-1.5 text-xs font-semibold text-neutral-900">
        {point.minggu}
        {point.tanggal ? (
          <span className="font-normal text-neutral-400"> · {point.tanggal}</span>
        ) : null}
      </p>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-neutral-500">Rencana</span>
          <span className="tabular-nums font-semibold text-neutral-900">
            {formatPercent(point.target)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-neutral-500">Capaian</span>
          <span
            className={`tabular-nums font-semibold ${
              hasActual ? "text-red-600" : "text-neutral-400"
            }`}
          >
            {hasActual ? formatPercent(point.nyata!) : "Belum ada"}
          </span>
        </div>
        {hasActual && point.deviasi !== null && (
          <div className="flex items-center justify-between gap-4 border-t border-neutral-100 pt-1">
            <span className="text-neutral-400">Deviasi</span>
            <span
              className={`tabular-nums font-medium ${
                isOnTrack ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {formatPercent(point.deviasi, true)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

function toShortWeekLabel(name: string): string {
  const num = extractWeekNumber(name);
  return num !== Number.MAX_SAFE_INTEGER ? `M${num}` : name;
}

export function SCurveChart({
  projectName,
  weeks,
  selectedWeekId,
  selectedWeekName,
  activeReport,
  defaultMode,
  compact = false,
  showPrintButton = false,
}: SCurveChartProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const scheduleConfig = getProjectScheduleConfig(projectName);
  const hasBaseline = Boolean(scheduleConfig);
  const [chartMode, setChartMode] = useState<"detailed" | "simple">(
    defaultMode ?? (hasBaseline ? "detailed" : "simple")
  );

  const data: ChartPoint[] = useMemo(() => {
    const recordedPoints: ChartPoint[] = weeks.map((week) => {
      const isSelected = week.id === selectedWeekId;
      const source = isSelected && activeReport ? activeReport : week.report;
      const target = source?.rencana_persen ?? 0;
      const nyata = source?.realisasi_persen ?? 0;
      return {
        key: week.id,
        minggu: week.name,
        shortLabel: toShortWeekLabel(week.name),
        tanggal: formatDateID(source?.updated_at ?? ""),
        target,
        nyata,
        deviasi: formatDeviation(nyata, target),
      };
    });

    if (!scheduleConfig) {
      return recordedPoints;
    }

    const byWeekNum = new Map<number, ChartPoint>();
    for (const pt of recordedPoints) {
      const num = extractWeekNumber(pt.minggu);
      if (num !== Number.MAX_SAFE_INTEGER) {
        byWeekNum.set(num, pt);
      }
    }

    const maxBaseWeek = scheduleConfig.baseline.length;
    const merged: ChartPoint[] = scheduleConfig.baseline.map((base) => {
      const actual = byWeekNum.get(base.weekNumber);
      if (actual) {
        return {
          ...actual,
          shortLabel: `M${base.weekNumber}`,
          tanggal: actual.tanggal || base.period,
        };
      }
      return {
        key: `plan-${base.weekNumber}`,
        minggu: base.name,
        shortLabel: `M${base.weekNumber}`,
        tanggal: base.period,
        target: base.targetPercent,
        nyata: null,
        deviasi: null,
      };
    });

    for (const pt of recordedPoints) {
      const num = extractWeekNumber(pt.minggu);
      if (num > maxBaseWeek && num !== Number.MAX_SAFE_INTEGER) {
        merged.push(pt);
      }
    }

    return merged;
  }, [weeks, selectedWeekId, activeReport, scheduleConfig]);

  const currentTarget = activeReport?.rencana_persen ?? 0;
  const currentNyata = activeReport?.realisasi_persen ?? 0;
  const currentDeviasi = formatDeviation(currentNyata, currentTarget);
  const isOnTrack = currentNyata >= currentTarget;

  const activeShortLabel = hasBaseline
    ? toShortWeekLabel(selectedWeekName)
    : selectedWeekName;

  const showingDetailed = Boolean(scheduleConfig && chartMode === "detailed");

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Kurva-S · {projectName}
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            <strong className="font-bold text-neutral-900">
              {selectedWeekName}
            </strong>
            {formatDateID(activeReport?.updated_at ?? "")
              ? ` · ${formatDateID(activeReport?.updated_at ?? "")}`
              : ""}
            {scheduleConfig
              ? ` · Time Schedule ${scheduleConfig.baseline.length} minggu`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {scheduleConfig && !compact && (
            <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
              <button
                type="button"
                onClick={() => setChartMode("detailed")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartMode === "detailed"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                Rinci (Jadwal)
              </button>
              <button
                type="button"
                onClick={() => setChartMode("simple")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  chartMode === "simple"
                    ? "bg-white text-neutral-900 shadow-xs"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                Grafik Ringkas
              </button>
            </div>
          )}

          {showPrintButton && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50"
            >
              <Printer className="h-3.5 w-3.5 text-neutral-500" />
              <span>Cetak / PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Chart Body */}
      <div className="mt-4">
        {showingDetailed && scheduleConfig ? (
          <DetailedSCurve
            config={scheduleConfig}
            weeks={weeks}
            selectedWeekId={selectedWeekId}
            activeReport={activeReport}
          />
        ) : (
          <div className="h-[230px] w-full min-w-0 sm:h-[300px]">
            {!mounted ? (
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-neutral-50 text-xs text-neutral-400">
                Menyiapkan grafik...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ top: 10, right: 14, left: -14, bottom: 2 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f0f0f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey={hasBaseline ? "shortLabel" : "minggu"}
                    tick={{ fill: "#525252", fontSize: 11 }}
                    axisLine={{ stroke: "#e5e5e5" }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickFormatter={(value: number) => `${value}%`}
                    tick={{ fill: "#737373", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<SCurveTooltip />} />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    height={30}
                    iconType="plainline"
                    formatter={(value: string) => (
                      <span className="text-xs font-medium text-neutral-600">
                        {value}
                      </span>
                    )}
                  />
                  {activeShortLabel && (
                    <ReferenceLine
                      x={activeShortLabel}
                      stroke="#d4d4d4"
                      strokeDasharray="3 3"
                      strokeWidth={1}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="target"
                    name="Rencana (%)"
                    stroke="#0f172a"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={{ r: 3, fill: "#0f172a", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 5.5, fill: "#0f172a", stroke: "#ffffff", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="nyata"
                    name="Capaian (%)"
                    stroke="#dc2626"
                    strokeWidth={2.5}
                    connectNulls={false}
                    dot={{ r: 4, fill: "#dc2626", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: "#dc2626", stroke: "#ffffff", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </div>

      {/* 2 Minimal Status Cards Below Chart */}
      {!compact && (
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-5">
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-xs font-medium text-neutral-500">
              Target Minggu Ini
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              {formatPercent(currentTarget)}
            </p>
            <p className="mt-1 text-xs text-neutral-400">{selectedWeekName}</p>
          </div>

          <div
            className={`rounded-xl border bg-white p-4 ${
              isOnTrack ? "border-emerald-200" : "border-red-200"
            }`}
          >
            <p className="text-xs font-medium text-neutral-500">Capaian</p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold tracking-tight text-red-600 sm:text-3xl">
              {formatPercent(currentNyata)}
            </p>
            <p
              className={`mt-1 text-xs font-medium ${
                isOnTrack ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {isOnTrack
                ? currentDeviasi > 0
                  ? `Lebih cepat (${formatPercent(currentDeviasi, true)})`
                  : "Sesuai target"
                : `Tertinggal (${formatPercent(currentDeviasi, true)})`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
