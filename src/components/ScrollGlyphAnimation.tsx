import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import "./ScrollGlyphAnimation.css";

type ScrollGlyphAnimationProps = {
  accentColor: string;
  scrollerRef: RefObject<HTMLDivElement | null>;
  sticky?: boolean;
};

export function ScrollGlyphAnimation({
  accentColor,
  scrollerRef,
  sticky = false,
}: ScrollGlyphAnimationProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const layer = layerRef.current;
    const video = videoRef.current;
    if (!scroller || !layer || !video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animationFrame = 0;
    let isVisible = document.visibilityState === "visible";
    let isIntersecting = true;

    const updateFrame = () => {
      animationFrame = 0;
      if (reducedMotion.matches || !isVisible || !isIntersecting) return;

      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const progress = Math.min(1, Math.max(0, scroller.scrollTop / maxScroll));
      const duration = video.duration;

      layer.style.setProperty("--sig-glyph-opacity", (0.055 + progress * 0.13).toFixed(3));
      layer.style.setProperty("--sig-glyph-accent-opacity", (0.018 + progress * 0.06).toFixed(3));

      if (video.readyState < 1 || !Number.isFinite(duration) || duration <= 0) return;

      const startTime = Math.min(1, duration * 0.12);
      const endTime = Math.max(startTime, duration - 0.04);
      const targetTime = startTime + progress * (endTime - startTime);
      if (Math.abs(video.currentTime - targetTime) > 0.06) {
        video.currentTime = targetTime;
      }
      video.pause();
    };

    const scheduleUpdate = () => {
      if (animationFrame || reducedMotion.matches || !isVisible || !isIntersecting) {
        return;
      }
      animationFrame = window.requestAnimationFrame(updateFrame);
    };

    const onVisibilityChange = () => {
      isVisible = document.visibilityState === "visible";
      if (isVisible) scheduleUpdate();
      else if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    };

    const onMotionPreferenceChange = () => {
      if (reducedMotion.matches) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        layer.style.setProperty("--sig-glyph-opacity", "0");
      } else {
        scheduleUpdate();
      }
    };

    const onVideoError = () => {
      console.error("SIG scroll glyph animation failed to load", video.error);
    };

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isIntersecting = Boolean(entry?.isIntersecting);
      if (isIntersecting) scheduleUpdate();
      else if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    });

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    intersectionObserver.observe(scroller);
    resizeObserver.observe(scroller);
    scroller.addEventListener("scroll", scheduleUpdate, { passive: true });
    video.addEventListener("loadedmetadata", scheduleUpdate);
    video.addEventListener("loadeddata", scheduleUpdate);
    video.addEventListener("error", onVideoError, { once: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionPreferenceChange);
    scheduleUpdate();

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      scroller.removeEventListener("scroll", scheduleUpdate);
      video.removeEventListener("loadedmetadata", scheduleUpdate);
      video.removeEventListener("loadeddata", scheduleUpdate);
      video.removeEventListener("error", onVideoError);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionPreferenceChange);
    };
  }, [scrollerRef]);

  const className = [
    "sig-scroll-glyphs",
    sticky ? "sig-scroll-glyphs--sticky" : "sig-scroll-glyphs--stage",
  ].join(" ");

  return (
    <div
      ref={layerRef}
      className={className}
      style={{ "--sig-glyph-accent": accentColor } as CSSProperties}
      aria-hidden="true"
    >
      <video
        ref={videoRef}
        className="sig-scroll-glyphs__video"
        muted
        playsInline
        preload="metadata"
        tabIndex={-1}
      >
        <source src="/sig-ambient-calligraphy.mp4" type="video/mp4" />
      </video>
    </div>
  );
}
