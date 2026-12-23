import {
  IMAGE_MAX_DIMENSION,
  IMAGE_QUALITY,
  IMAGE_TARGET_MAX_BYTES,
} from "@/lib/constants";

export interface CompressedImage {
  fileName: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  savedPercent: number;
}

function toJpegFileName(originalName: string): string {
  const base = originalName.replace(/\.[^/.]+$/, "").trim();
  const safeBase = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${safeBase || "foto_lapangan"}.jpg`;
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

type DecodedImage =
  | { kind: "bitmap"; source: ImageBitmap; width: number; height: number }
  | { kind: "element"; source: HTMLImageElement; width: number; height: number };

function loadImageElement(file: File): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        kind: "element",
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          `Gagal membaca foto "${file.name}". Jika format HEIC tidak didukung browser, gunakan JPG/PNG.`
        )
      );
    };
    img.src = objectUrl;
  });
}

async function decodeImage(file: File): Promise<DecodedImage> {
  // Gunakan createImageBitmap bila tersedia agar orientasi EXIF kamera HP tetap benar
  // dan pemakaian memori lebih efisien pada foto berukuran besar (5–10+ MB).
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        kind: "bitmap",
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
      };
    } catch {
      // Fallback ke HTMLImageElement bila browser tidak mendukung opsi ini
    }
  }
  return loadImageElement(file);
}

function drawToCanvas(
  decoded: DecodedImage,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D tidak tersedia pada browser ini.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(decoded.source, 0, 0, targetWidth, targetHeight);

  return canvas;
}

/**
 * Mengompres foto kamera HP berukuran besar (mis. 5–10+ MB) langsung di browser
 * sebelum diunggah ke Google Drive melalui Google Apps Script.
 * - Sisi terpanjang dibatasi maksimal 1280px (landscape maupun portrait).
 * - Kualitas JPEG disesuaikan bertahap hingga ukuran berada di bawah ~450 KB.
 */
export async function compressImageToBase64(
  file: File,
  maxDimension = IMAGE_MAX_DIMENSION,
  initialQuality = IMAGE_QUALITY,
  targetMaxBytes = IMAGE_TARGET_MAX_BYTES
): Promise<CompressedImage> {
  const decoded = await decodeImage(file);

  try {
    const longestSide = Math.max(decoded.width, decoded.height);
    const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
    let targetWidth = Math.max(1, Math.round(decoded.width * scale));
    let targetHeight = Math.max(1, Math.round(decoded.height * scale));

    let canvas = drawToCanvas(decoded, targetWidth, targetHeight);
    const mimeType = "image/jpeg";

    const qualitySteps = [initialQuality, 0.68, 0.58, 0.48];
    let dataUrl = "";
    let base64 = "";
    let compressedSize = 0;

    for (const quality of qualitySteps) {
      dataUrl = canvas.toDataURL(mimeType, quality);
      const commaIdx = dataUrl.indexOf(",");
      base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      compressedSize = estimateBase64Bytes(base64);
      if (compressedSize <= targetMaxBytes) {
        break;
      }
    }

    // Jika masih melebihi target (foto sangat detail), perkecil sedikit lagi ke maks 1024px
    if (compressedSize > targetMaxBytes && Math.max(targetWidth, targetHeight) > 1024) {
      const retryScale = 1024 / Math.max(targetWidth, targetHeight);
      targetWidth = Math.max(1, Math.round(targetWidth * retryScale));
      targetHeight = Math.max(1, Math.round(targetHeight * retryScale));
      canvas = drawToCanvas(decoded, targetWidth, targetHeight);
      dataUrl = canvas.toDataURL(mimeType, 0.55);
      const commaIdx = dataUrl.indexOf(",");
      base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      compressedSize = estimateBase64Bytes(base64);
    }

    // Bebaskan memori canvas segera
    canvas.width = 0;
    canvas.height = 0;

    const savedPercent =
      file.size > 0
        ? Math.max(0, Math.round(((file.size - compressedSize) / file.size) * 100))
        : 0;

    return {
      fileName: toJpegFileName(file.name),
      mimeType,
      base64,
      previewUrl: dataUrl,
      originalSize: file.size,
      compressedSize,
      width: targetWidth,
      height: targetHeight,
      savedPercent,
    };
  } finally {
    if (decoded.kind === "bitmap") {
      decoded.source.close();
    }
  }
}
