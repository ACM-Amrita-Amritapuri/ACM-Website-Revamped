import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import "./ScrollScrubVideo.css";

type ScrollScrubVideoProps = {
  scrollerRef: RefObject<HTMLElement | null>;
  rangeRef?: Readonly<{ current: HTMLElement | null }>;
  accentColor?: string;
  sticky?: boolean;
  ambient?: boolean;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function ScrollScrubVideo({
  scrollerRef,
  rangeRef,
  accentColor = "transparent",
  sticky = false,
  ambient = false,
}: ScrollScrubVideoProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const layer = layerRef.current;
    const scene = layer?.parentElement;
    const video = videoRef.current;
    if (!scroller || !layer || !video) return;
    layer.style.setProperty("--sig-video-lift", "0%");
    scene?.style.setProperty("--sig-video-lift", "0%");

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animationFrame = 0;
    let metadataReady = video.readyState >= HTMLMediaElement.HAVE_METADATA;
    let isVisible = document.visibilityState === "visible";
    let isIntersecting = true;
    let lastRequestedTime = -1;
    let lastSeekAt = 0;

    const getScrollProgress = () => {
      const range = rangeRef?.current;
      if (!range) {
        const scrollableDistance = scroller.scrollHeight - scroller.clientHeight;
        return scrollableDistance > 0 ? clamp01(scroller.scrollTop / scrollableDistance) : 0;
      }

      const scrollerTop = scroller.getBoundingClientRect().top;
      const sectionTop = scroller.scrollTop + range.getBoundingClientRect().top - scrollerTop;
      const sectionDistance = Math.max(0, range.offsetHeight - scroller.clientHeight);
      return sectionDistance > 0 ? clamp01((scroller.scrollTop - sectionTop) / sectionDistance) : 0;
    };

    const draw = () => {
      animationFrame = 0;
      if (!isVisible || !isIntersecting || !metadataReady) return;

      if (!video.paused) video.pause();
      const rawProgress = getScrollProgress();
      // Front-load visible motion on long scroll tracks while preserving both endpoints.
      const progress = Math.pow(rawProgress, 0.68);
      const lift = `${-progress * 100}%`;
      layer.style.setProperty("--sig-video-lift", lift);
      scene?.style.setProperty("--sig-video-lift", lift);

      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;

      const targetTime = (reducedMotion.matches ? 0 : progress) * duration;
      const now = performance.now();
      const targetChanged = Math.abs(targetTime - lastRequestedTime) >= 0.025;
      if (!targetChanged && video.seeking) return;
      if (video.seeking && now - lastSeekAt < 45) return;
      if (!video.seeking && Math.abs(video.currentTime - targetTime) < 0.025) return;

      // Replace an old in-flight seek with the newest scroll position at most ~22 times/sec.
      // This keeps the frame close to the user's scroll without building a seek queue.
      try {
        video.currentTime = targetTime;
        lastRequestedTime = targetTime;
        lastSeekAt = now;
      } catch {
        // The media can briefly become unseekable while metadata or a new range loads.
      }
    };

    const scheduleDraw = () => {
      if (!animationFrame && isVisible && isIntersecting) {
        animationFrame = window.requestAnimationFrame(draw);
      }
    };

    const onMetadata = () => {
      metadataReady = true;
      video.pause();
      video.currentTime = 0;
      scheduleDraw();
    };
    const onSeeked = () => scheduleDraw();
    const onPlay = () => video.pause();
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = Boolean(entry?.isIntersecting);
        if (isIntersecting) scheduleDraw();
        else if (animationFrame) {
          window.cancelAnimationFrame(animationFrame);
          animationFrame = 0;
        }
      },
      { root: scroller },
    );
    const resizeObserver = new ResizeObserver(scheduleDraw);
    const onVisibilityChange = () => {
      isVisible = document.visibilityState === "visible";
      if (isVisible) scheduleDraw();
      else if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    };

    video.addEventListener("loadedmetadata", onMetadata);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("play", onPlay);
    scroller.addEventListener("scroll", scheduleDraw, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", scheduleDraw);
    intersectionObserver.observe(layer);
    resizeObserver.observe(scroller);
    if (rangeRef?.current) resizeObserver.observe(rangeRef.current);

    if (metadataReady) onMetadata();

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      video.removeEventListener("loadedmetadata", onMetadata);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("play", onPlay);
      scroller.removeEventListener("scroll", scheduleDraw);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", scheduleDraw);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      video.pause();
    };
  }, [rangeRef, scrollerRef]);

  const className = [
    "sig-scroll-video",
    sticky ? "sig-scroll-video--sticky" : "sig-scroll-video--stage",
    ambient && "sig-scroll-video--ambient",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={layerRef}
      className={className}
      style={{ "--sig-video-accent": accentColor } as CSSProperties}
      aria-hidden="true"
    >
      <video
        ref={videoRef}
        className="sig-scroll-video__media"
        src="/sig-ambient-calligraphy.mp4"
        muted
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        tabIndex={-1}
      />
      <div className="sig-scroll-video__veil" />
    </div>
  );
}
