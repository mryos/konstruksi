export function formatPercent(value: number, withSign = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (withSign && safe > 0) return `+${fixed}%`;
  return `${fixed}%`;
}

export function formatPercentShort(value: number, withSign = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  if (withSign && safe > 0) return `+${fixed}%`;
  return `${fixed}%`;
}

export function formatDeviation(realisasi: number, rencana: number): number {
  const diff = realisasi - rencana;
  return Number(diff.toFixed(2));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function parseDateSafe(isoOrText: string): { date: Date; dateOnly: boolean } | null {
  const trimmed = (isoOrText ?? "").trim();
  if (!trimmed) return null;

  // Format tanggal saja (YYYY-MM-DD) diparsing di waktu lokal agar tanggal tidak bergeser zona waktu
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const localDate = new Date(year, month, day);
    if (!Number.isNaN(localDate.getTime())) {
      return { date: localDate, dateOnly: true };
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return { date: parsed, dateOnly: false };
}

export function formatDateID(isoOrText: string): string {
  const parsed = parseDateSafe(isoOrText);
  if (!parsed) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed.date);
}

export function toDateInputValue(isoOrText?: string): string {
  const parsed = isoOrText ? parseDateSafe(isoOrText) : null;
  const target = parsed ? parsed.date : new Date();
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateTimeID(isoOrText: string): string {
  if (!isoOrText) return "Belum disimpan";
  const parsed = parseDateSafe(isoOrText);
  if (!parsed) return isoOrText;
  if (parsed.dateOnly) {
    return formatDateID(isoOrText);
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed.date);
}

function extractDriveFileId(url: string, fileId?: string): string {
  const cleanId = (fileId ?? "").trim();
  if (cleanId) return cleanId;

  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";

  const fileMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) return fileMatch[1];

  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];

  return "";
}

/**
 * Mengembalikan URL gambar Google Drive yang valid berdasarkan fileId.
 * Ini juga memperbaiki URL rusak dari skrip lama (mis. "https://google.com<id>&sz=w1000").
 */
export function getDriveImageDisplayUrl(url: string, fileId?: string): string {
  const trimmed = (url ?? "").trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  const extractedId = extractDriveFileId(trimmed, fileId);
  if (extractedId) {
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(
      extractedId
    )}&sz=w1200`;
  }

  return trimmed;
}

/**
 * URL cadangan (lh3.googleusercontent.com) bila endpoint thumbnail gagal dimuat.
 */
export function getDriveImageFallbackUrl(url: string, fileId?: string): string {
  const extractedId = extractDriveFileId(url, fileId);
  if (!extractedId) return "";
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(
    extractedId
  )}=w1200`;
}

export function getDriveFileViewUrl(fileId: string, fallbackUrl = ""): string {
  if (fileId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;
  }
  return fallbackUrl;
}
