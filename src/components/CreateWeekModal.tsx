"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";

interface CreateWeekModalProps {
  open: boolean;
  projectName: string;
  suggestedName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export function CreateWeekModal({
  open,
  projectName,
  suggestedName,
  isSubmitting,
  onClose,
  onSubmit,
}: CreateWeekModalProps) {
  const [name, setName] = useState(suggestedName);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError("Nama minggu tidak boleh kosong.");
      return;
    }
    setValidationError("");
    await onSubmit(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-week-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="create-week-title"
              className="text-base font-semibold text-neutral-900"
            >
              Tambah Minggu Baru
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Proyek {projectName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1 text-neutral-400 transition-colors hover:text-neutral-700 disabled:opacity-50"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="week-name-input"
              className="mb-1.5 block text-xs font-medium text-neutral-600"
            >
              Nama Minggu
            </label>
            <input
              id="week-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Minggu 1"
              autoFocus
              disabled={isSubmitting}
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-base font-medium text-neutral-900 outline-none transition-colors focus:border-neutral-900 disabled:text-neutral-400 sm:text-sm"
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-rose-600">{validationError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? "Membuat..." : "Buat"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
