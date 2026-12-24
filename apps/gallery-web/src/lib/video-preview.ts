import type { MouseEvent } from "react";

export function allowMotionPreview() {
  return typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function previewOnHover({ currentTarget }: MouseEvent<HTMLVideoElement>) {
  if (allowMotionPreview()) void currentTarget.play().catch(() => undefined);
}

export function resetPreview({ currentTarget }: MouseEvent<HTMLVideoElement>) {
  currentTarget.pause();
  currentTarget.currentTime = 0.1;
}
