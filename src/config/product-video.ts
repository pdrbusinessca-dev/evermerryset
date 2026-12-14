/**
 * Owner-supplied product video (Dec 2026). Original kept untouched in
 * assets/originals/video/evermerry-tree-original.mp4.
 *
 * - 1080p: the original streams, losslessly remuxed with the index at the front
 *   ("faststart") so playback starts without downloading the whole file.
 * - 720p: a lighter H.264 version (about 5.6 MB) for phones and tablets.
 * To replace the video: put the new MP4 in public/videos/ and update this file.
 */
export const productVideo = {
  title: "The EverMerry Premium Christmas Tree in motion",
  /** Gallery position: 1 = right after the main photo. */
  position: 1,
  poster: "/videos/evermerry-tree-poster.webp",
  sources: [
    { src: "/videos/evermerry-tree-1080.mp4", type: "video/mp4", media: "(min-width: 1024px)" },
    { src: "/videos/evermerry-tree-720.mp4", type: "video/mp4" },
  ],
  width: 1920,
  height: 1080,
  durationSeconds: 26,
} as const;

export type ProductVideo = typeof productVideo;
