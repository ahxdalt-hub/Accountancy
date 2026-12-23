'use client';

type VideoPlayerProps = {
  src: string;
  title: string;
  onEnded?: () => void;
};

/** Lightweight native video player. No extra dependencies. */
export function VideoPlayer({ src, title, onEnded }: VideoPlayerProps) {
  return (
    <video
      key={src}
      src={src}
      title={title}
      controls
      playsInline
      preload="metadata"
      controlsList="nodownload"
      onEnded={onEnded}
      className="h-full w-full bg-ink object-contain"
      aria-label={title}
    />
  );
}
