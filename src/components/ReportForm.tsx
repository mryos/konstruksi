"use client";

import { useState } from "react";
import { AlertCircle, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import {
  formatDateID,
  formatDeviation,
  formatPercent,
  toDateInputValue,
} from "@/lib/format";
import type { WeeklyReport } from "@/types/project";

interface ReportFormProps {
  projectName: string;
  weekName: string;
  report: WeeklyReport | null;
  isLoading: boolean;
  isSaving: boolean;
  onSave: (report: WeeklyReport) => Promise<void>;
}

interface FormState {
  tanggal: string;
  rencana_persen: string;
  realisasi_persen: string;
  catatan: string;
}

function toFormState(report: WeeklyReport | null): FormState {
  return {
    tanggal: toDateInputValue(report?.updated_at),
    rencana_persen:
      report && Number.isFinite(report.rencana_persen)
        ? String(report.rencana_persen)
        : "0",
    realisasi_persen:
      report && Number.isFinite(report.realisasi_persen)
        ? String(report.realisasi_persen)
        : "0",
    catatan: report?.catatan ?? "",
  };
}

export function ReportForm({
  projectName,
  weekName,
  report,
  isLoading,
  isSaving,
  onSave,
}: ReportFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(report));
  const [error, setError] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  const updateField = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setError("");
  };

  const targetNum = Number.parseFloat(form.rencana_persen) || 0;
  const capaianNum = Number.parseFloat(form.realisasi_persen) || 0;
  const deviasiPreview = formatDeviation(capaianNum, targetNum);
  const isOnTrack = capaianNum >= targetNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number.parseFloat(form.rencana_persen);
    const capaian = Number.parseFloat(form.realisasi_persen);

    if (!form.tanggal) {
      setError("Tanggal pengecekan wajib diisi.");
      return;
    }
    if (Number.isNaN(target) || target < 0 || target > 100) {
      setError("Target (%) harus antara 0 sampai 100.");
      return;
    }
    if (Number.isNaN(capaian) || capaian < 0 || capaian > 100) {
      setError("Capaian (%) harus antara 0 sampai 100.");
      return;
    }

    setError("");
    const payload: WeeklyReport = {
      minggu: weekName,
      rencana_persen: Number(target.toFixed(2)),
      realisasi_persen: Number(capaian.toFixed(2)),
      catatan: form.catatan.trim(),
      updated_at: form.tanggal,
    };

    await onSave(payload);
    setIsDirty(false);
  };

  const savedDateLabel = formatDateID(report?.updated_at ?? "");

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Isi / Edit Progres
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            {projectName} · <strong className="font-semibold text-neutral-600">{weekName}</strong>
            {savedDateLabel ? ` · ${savedDateLabel}` : ""}
          </p>
        </div>

        {isDirty && (
          <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
            Belum disimpan
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="mt-5 animate-pulse space-y-4">
          <div className="h-11 rounded-xl bg-neutral-100" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-xl bg-neutral-100" />
            <div className="h-11 rounded-xl bg-neutral-100" />
          </div>
          <div className="h-24 rounded-xl bg-neutral-100" />
          <div className="h-12 rounded-xl bg-neutral-100" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="tanggal-input"
              className="mb-1.5 block text-xs font-medium text-neutral-600"
            >
              Tanggal Pengecekan
            </label>
            <input
              id="tanggal-input"
              type="date"
              value={form.tanggal}
              onChange={(e) => updateField("tanggal", e.target.value)}
              disabled={isSaving}
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-base font-medium text-neutral-900 outline-none transition-colors focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="target-input"
                className="mb-1.5 block text-xs font-medium text-neutral-600"
              >
                Target (%)
              </label>
              <input
                id="target-input"
                type="number"
                step="0.01"
                min="0"
                max="100"
                inputMode="decimal"
                value={form.rencana_persen}
                onChange={(e) => updateField("rencana_persen", e.target.value)}
                disabled={isSaving}
                className="tabular-nums h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-base font-medium text-neutral-900 outline-none transition-colors focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="capaian-input"
                className="mb-1.5 block text-xs font-medium text-neutral-600"
              >
                Capaian (%)
              </label>
              <input
                id="capaian-input"
                type="number"
                step="0.01"
                min="0"
                max="100"
                inputMode="decimal"
                value={form.realisasi_persen}
                onChange={(e) =>
                  updateField("realisasi_persen", e.target.value)
                }
                disabled={isSaving}
                className="tabular-nums h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-base font-medium text-neutral-900 outline-none transition-colors focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
              />
            </div>
          </div>

          {/* Live Deviasi Preview */}
          <div
            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
              isOnTrack
                ? "border-emerald-200/80 bg-emerald-50/60 text-emerald-700"
                : "border-red-200/80 bg-red-50/60 text-red-700"
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              {isOnTrack ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              Selisih (Capaian − Target)
            </span>
            <span className="tabular-nums font-semibold">
              {formatPercent(deviasiPreview, true)}
            </span>
          </div>

          <div>
            <label
              htmlFor="catatan-input"
              className="mb-1.5 block text-xs font-medium text-neutral-600"
            >
              Catatan Internal
            </label>
            <textarea
              id="catatan-input"
              rows={4}
              value={form.catatan}
              onChange={(e) => updateField("catatan", e.target.value)}
              disabled={isSaving}
              placeholder="Hasil cek lapangan atau catatan perbandingan vendor..."
              className="w-full resize-y rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-base leading-relaxed text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSaving ? "Menyimpan..." : "Simpan Progres"}</span>
          </button>

          <p className="text-center text-[11px] text-neutral-400">
            Tanggal laporan: {savedDateLabel || "Belum disimpan"}
          </p>
        </form>
      )}
    </section>
  );
}
