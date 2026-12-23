"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { DriveImage } from "@/components/DriveImage";
import type { WeekPhoto } from "@/types/project";

interface PhotoModalProps {
  photos: WeekPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function PhotoModal({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: PhotoModalProps) {
  const photo =
    activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length
      ? photos[activeIndex]
      : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && photos.length > 1) {
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      }
      if (e.key === "ArrowRight" && photos.length > 1) {
        onChangeIndex((activeIndex + 1) % photos.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, photos.length, onClose, onChangeIndex]);

  if (!photo || activeIndex === null) return null;

  const goPrev = () => {
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    onChangeIndex((activeIndex + 1) % photos.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-neutral-950/90 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview foto ${photo.name}`}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-4 px-4 py-3 text-white sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{photo.name}</p>
          <p className="text-xs text-neutral-400">
            Foto {activeIndex + 1} dari {photos.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup preview"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Center Image Area */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-2 sm:px-14"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Foto sebelumnya"
            className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75 sm:left-4"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <DriveImage
          url={photo.url}
          fileId={photo.id}
          alt={photo.description || photo.name}
          loading="eager"
          className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Foto berikutnya"
            className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75 sm:right-4"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Caption Footer */}
      <div
        className="border-t border-white/10 bg-neutral-950/70 px-4 py-3 text-center sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mx-auto max-w-3xl text-sm text-neutral-200">
          {photo.description || (
            <span className="text-neutral-400">Tidak ada keterangan foto.</span>
          )}
        </p>
      </div>
    </div>
  );
}
