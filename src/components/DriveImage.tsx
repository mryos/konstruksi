"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import {
  getDriveImageDisplayUrl,
  getDriveImageFallbackUrl,
} from "@/lib/format";

interface DriveImageProps {
  url: string;
  fileId?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

/**
 * Komponen gambar Google Drive yang tangguh:
 * 1) Menggunakan drive.google.com/thumbnail?id=...&sz=w1200
 * 2) Otomatis mencoba fallback lh3.googleusercontent.com/d/...=w1200 bila gagal
 */
export function DriveImage({
  url,
  fileId,
  alt,
  className = "",
  loading = "lazy",
}: DriveImageProps) {
  const primary = getDriveImageDisplayUrl(url, fileId);
  const fallback = getDriveImageFallbackUrl(url, fileId);
  const key = `${fileId ?? ""}|${primary}`;

  // stage: 0 = primary, 1 = fallback, 2 = failed
  const [errorState, setErrorState] = useState<{ key: string; stage: number }>({
    key: "",
    stage: 0,
  });

  const stage = errorState.key === key ? errorState.stage : 0;
  const activeSrc = stage === 0 ? primary : stage === 1 ? fallback : "";

  if (!activeSrc || stage >= 2) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-neutral-50 text-neutral-300 ${className}`}
      >
        <ImageOff className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        if (stage === 0 && fallback && fallback !== primary) {
          setErrorState({ key, stage: 1 });
        } else {
          setErrorState({ key, stage: 2 });
        }
      }}
      className={className}
    />
  );
}
