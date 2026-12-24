"use client";

import { Camera, RefreshCcw, Upload, X } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useCamera } from "@/hooks/useCamera";
import { toUserMessage } from "@/lib/errors";
import {
  blobToDataUrl,
  compressImageFile,
  formatFileSize,
} from "@/lib/utils/photo";
import type { PhotoSource } from "@/types/database";

export interface CameraCaptureProps {
  /** Allow gallery upload fallback. MUST be false for proof photos (done/confirm/reopen). */
  allowUpload: boolean;
  photoDataUrl: string | null;
  photoSource: PhotoSource | null;
  onPhotoSelected: (result: {
    blob: Blob;
    dataUrl: string;
    source: PhotoSource;
  }) => void;
  onClearPhoto: () => void;
  label?: string;
}

/**
 * Live rear-camera capture using getUserMedia + canvas compression.
 * Optionally supports gallery upload for new reports only.
 */
export function CameraCapture({
  allowUpload,
  photoDataUrl,
  photoSource,
  onPhotoSelected,
  onClearPhoto,
  label = "1. Photo of the issue",
}: CameraCaptureProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sizeLabel, setSizeLabel] = useState<string | null>(null);

  const {
    videoRef,
    isActive,
    isStarting,
    permissionDenied,
    errorMessage: cameraError,
    startCamera,
    stopCamera,
    capturePhoto,
  } = useCamera();

  async function handleCapture() {
    if (processing) return;
    setProcessing(true);
    setUploadError(null);
    try {
      const blob = await capturePhoto();
      if (!blob) return;
      const dataUrl = await blobToDataUrl(blob);
      setSizeLabel(formatFileSize(blob.size));
      stopCamera();
      onPhotoSelected({ blob, dataUrl, source: "camera" });
    } catch (error) {
      setUploadError(toUserMessage(error));
    } finally {
      setProcessing(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || processing) return;

    setProcessing(true);
    setUploadError(null);
    try {
      const blob = await compressImageFile(file);
      const dataUrl = await blobToDataUrl(blob);
      setSizeLabel(formatFileSize(blob.size));
      stopCamera();
      onPhotoSelected({ blob, dataUrl, source: "upload" });
    } catch (error) {
      setUploadError(toUserMessage(error));
    } finally {
      setProcessing(false);
    }
  }

  const combinedError = uploadError ?? cameraError;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
          {label}
        </span>
        <span className="text-[var(--text-xs)] text-[var(--text-muted)]">
          Avoid faces in photos
        </span>
      </div>

      {photoDataUrl ? (
        <div className="surface-card flex flex-col gap-3 overflow-hidden p-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-subtle)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoDataUrl}
              alt="Selected photo preview"
              className="h-full w-full object-cover"
            />
            <span className="absolute start-2.5 top-2.5 rounded-[var(--radius-pill)] bg-[var(--surface)]/92 px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]">
              {photoSource === "upload" ? "Uploaded" : "Live camera"}
              {sizeLabel ? ` · ${sizeLabel}` : ""}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClearPhoto();
                setSizeLabel(null);
                void startCamera();
              }}
            >
              <RefreshCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Retake photo</span>
            </Button>

            {allowUpload && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing}
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Choose another</span>
              </Button>
            )}
          </div>
        </div>
      ) : isActive ? (
        <div className="surface-card flex flex-col gap-3 overflow-hidden p-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-3 top-3 rounded-[var(--radius-pill)] bg-black/65 px-3 py-1 text-center text-[var(--text-xs)] font-medium text-white">
              Keep faces out of frame
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => void handleCapture()}
              disabled={processing}
              className="flex-1"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{processing ? "Saving..." : "Capture photo"}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={stopCamera}
              disabled={processing}
              aria-label="Cancel camera"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cancel</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={() => void startCamera()}
              disabled={isStarting || processing}
              className="flex-1"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isStarting ? "Opening camera..." : "Take live photo"}</span>
            </Button>

            {allowUpload && (
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={processing}
                className="flex-1"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{processing ? "Processing..." : "Upload photo"}</span>
              </Button>
            )}
          </div>

          {allowUpload && (
            <p className="text-[var(--text-xs)] text-[var(--text-muted)]">
              Uploaded photos are labeled &ldquo;Uploaded&rdquo; on the public
              board. Photos are compressed under 300 KB and location metadata is
              stripped.
            </p>
          )}
        </div>
      )}

      {allowUpload && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />
      )}

      {combinedError && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          <p>{combinedError}</p>
          {permissionDenied && !allowUpload && (
            <p className="mt-1 text-[var(--text-xs)]">
              Open your browser site settings (lock icon in the address bar),
              set Camera to Allow, and reload this page.
            </p>
          )}
          {permissionDenied && allowUpload && (
            <p className="mt-1 text-[var(--text-xs)]">
              You can tap &ldquo;Upload photo&rdquo; above instead, or allow
              camera access in browser settings.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
