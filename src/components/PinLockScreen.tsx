"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Lock } from "lucide-react";
import { getInternalPin } from "@/lib/apps-script";
import { APP_TITLE } from "@/lib/constants";

interface PinLockScreenProps {
  onUnlock: () => void;
}

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setError("Masukkan PIN terlebih dahulu.");
      return;
    }

    const expectedPin = getInternalPin();
    if (trimmed === expectedPin) {
      setError("");
      onUnlock();
    } else {
      setError("PIN tidak sesuai.");
      setPin("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-5 py-12">
      <div className="w-full max-w-xs">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 text-neutral-800">
            <Lock className="h-4 w-4" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-neutral-900">
            {APP_TITLE}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Masukkan PIN Internal untuk masuk.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <div className="relative">
            <input
              id="internal-pin-input"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              placeholder="••••"
              aria-label="PIN Internal"
              className="tabular-nums h-12 w-full rounded-xl border border-neutral-300 bg-white pr-11 pl-4 text-center text-xl font-semibold tracking-[0.45em] text-neutral-900 outline-none transition-colors placeholder:tracking-[0.35em] placeholder:text-neutral-300 focus:border-neutral-900"
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-neutral-400 transition-colors hover:text-neutral-700"
            >
              {showPin ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {error && (
            <p
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-900 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
          >
            Masuk
          </button>
        </form>
      </div>
    </div>
  );
}
