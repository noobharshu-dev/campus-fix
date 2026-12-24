"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { captureVideoFrameAsJpeg } from "@/lib/utils/photo";
import { toUserMessage } from "@/lib/errors";

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isActive: boolean;
  isStarting: boolean;
  permissionDenied: boolean;
  errorMessage: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  capturePhoto: () => Promise<Blob | null>;
}

/**
 * Manages a live rear-facing camera stream via getUserMedia and captures frames to JPEG.
 * Always stops tracks on unmount or explicit stop.
 */
export function useCamera(): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setIsStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    setErrorMessage(null);
    setPermissionDenied(false);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMessage(
        "Live camera is not available on this browser. Make sure you are on HTTPS or localhost."
      );
      return;
    }

    setIsStarting(true);
    try {
      stopCamera();
      setIsStarting(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsActive(true);
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setPermissionDenied(true);
        setErrorMessage(
          "Camera access is blocked. Allow camera permission in your browser settings to take a live photo."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setErrorMessage("No camera was found on this device.");
      } else {
        setErrorMessage(
          "Could not start the camera. Try closing other apps using the camera and retry."
        );
      }
      setIsActive(false);
    } finally {
      setIsStarting(false);
    }
  }, [stopCamera]);

  // Attach the MediaStream once the <video> element is rendered.
  useEffect(() => {
    if (isActive && videoRef.current && streamRef.current) {
      const video = videoRef.current;
      video.srcObject = streamRef.current;
      void video.play().catch(() => {
        // Ignore autoplay rejection; user gesture already opened camera.
      });
    }
  }, [isActive]);

  const capturePhoto = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || !isActive) return null;
    try {
      setErrorMessage(null);
      return await captureVideoFrameAsJpeg(video);
    } catch (error) {
      setErrorMessage(toUserMessage(error));
      return null;
    }
  }, [isActive]);

  return {
    videoRef,
    isActive,
    isStarting,
    permissionDenied,
    errorMessage,
    startCamera,
    stopCamera,
    capturePhoto,
  };
}
