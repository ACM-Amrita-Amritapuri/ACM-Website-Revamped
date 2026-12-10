import type { CSSProperties, Ref } from "react";
import "./SigAmbientVideo.css";

export function SigAmbientVideo({
  subtle = false,
  scrollControlled = false,
  tintHue,
  videoRef,
}: {
  subtle?: boolean;
  scrollControlled?: boolean;
  tintHue?: string;
  videoRef?: Ref<HTMLVideoElement>;
}) {
  const classes = [
    "sig-ambient-video",
    subtle && "sig-ambient-video--subtle",
    tintHue && "sig-ambient-video--tinted",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <video
      ref={videoRef}
      className={classes}
      style={tintHue ? ({ "--sig-ambient-hue": tintHue } as CSSProperties) : undefined}
      autoPlay={!scrollControlled}
      muted
      loop={!scrollControlled}
      playsInline
      preload={scrollControlled ? "auto" : "metadata"}
      aria-hidden="true"
      tabIndex={-1}
    >
      <source src="/sig-ambient-calligraphy.mp4" type="video/mp4" />
    </video>
  );
}
