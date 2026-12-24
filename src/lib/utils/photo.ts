import { AppError } from "@/lib/errors";

export const MAX_PHOTO_LONG_SIDE = 1280;
export const MAX_PHOTO_BYTES = 300 * 1024; // 300 KB target per TRD/AGENTS.md
const ALLOWED_UPLOAD_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const QUALITY_STEPS = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35];

function computeTargetSize(width: number, height: number): {
  width: number;
  height: number;
} {
  const longSide = Math.max(width, height);
  if (longSide <= MAX_PHOTO_LONG_SIDE) {
    return { width, height };
  }
  const scale = MAX_PHOTO_LONG_SIDE / longSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new AppError("VALIDATION", "Could not process the photo."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

/**
 * Exports a canvas as a compressed JPEG blob under 300 KB.
 * Re-encoding through a canvas strips hidden metadata such as GPS/EXIF.
 */
async function compressCanvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  let lastBlob: Blob | null = null;
  for (const quality of QUALITY_STEPS) {
    const blob = await canvasToBlob(canvas, quality);
    lastBlob = blob;
    if (blob.size <= MAX_PHOTO_BYTES) {
      return blob;
    }
  }
  if (!lastBlob) {
    throw new AppError("VALIDATION", "Could not compress the photo.");
  }
  return lastBlob;
}

/**
 * Captures the current frame from a video element and returns a compressed JPEG blob.
 * Uses the video stream's actual intrinsic dimensions (handles phone rotation).
 */
export async function captureVideoFrameAsJpeg(
  video: HTMLVideoElement
): Promise<Blob> {
  const srcWidth = video.videoWidth;
  const srcHeight = video.videoHeight;
  if (!srcWidth || !srcHeight) {
    throw new AppError(
      "VALIDATION",
      "Camera is still starting. Wait a second and tap capture again."
    );
  }

  const target = computeTargetSize(srcWidth, srcHeight);
  const canvas = document.createElement("canvas");
  canvas.width = target.width;
  canvas.height = target.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new AppError("VALIDATION", "Could not capture photo on this browser.");
  }
  ctx.drawImage(video, 0, 0, target.width, target.height);

  return compressCanvasToJpeg(canvas);
}

/**
 * Validates, resizes (~1280px long side), and compresses an uploaded image file
 * to JPEG under 300 KB. Re-drawing strips EXIF/GPS metadata.
 */
export async function compressImageFile(file: File): Promise<Blob> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new AppError(
      "VALIDATION",
      "Please choose a JPEG, PNG, or WebP photo."
    );
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const target = computeTargetSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new AppError("VALIDATION", "Could not process the selected photo.");
    }
    ctx.drawImage(bitmap, 0, 0, target.width, target.height);

    return await compressCanvasToJpeg(canvas);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "VALIDATION",
      "That file could not be read as a photo. Please try another image."
    );
  } finally {
    bitmap?.close();
  }
}

/** Converts a Blob to a base64 data URL (used for preview & sessionStorage draft). */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new AppError("VALIDATION", "Could not save photo preview."));
      }
    };
    reader.onerror = () =>
      reject(new AppError("VALIDATION", "Could not save photo preview."));
    reader.readAsDataURL(blob);
  });
}

/** Converts a data URL back into a JPEG Blob for uploading after login. */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

/** Formats a byte count into a short human label like "184 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}
