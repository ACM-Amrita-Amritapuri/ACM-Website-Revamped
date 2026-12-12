import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import "./ScrollScrubVideo.css";

type ScrollScrubVideoProps = {
  scrollerRef: RefObject<HTMLElement | null>;
  rangeRef?: Readonly<{ current: HTMLElement | null }>;
  accentColor?: string;
  sticky?: boolean;
  ambient?: boolean;
  imageSrc?: string;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function ScrollScrubVideo({
  scrollerRef,
  rangeRef,
  accentColor = "transparent",
  sticky = false,
  ambient = false,
  imageSrc,
}: ScrollScrubVideoProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const typingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const layer = layerRef.current;
    const video = videoRef.current;
    const image = imageRef.current;
    const typing = typingRef.current;
    if (imageSrc) {
      if (!scroller || !layer || !image) return;
      let animationFrame = 0;
      const draw = () => {
        animationFrame = 0;
        const range = rangeRef?.current;
        let progress = 0;
        if (range) {
          const scrollerTop = scroller.getBoundingClientRect().top;
          const sectionTop = scroller.scrollTop + range.getBoundingClientRect().top - scrollerTop;
          const sectionDistance = Math.max(0, range.offsetHeight - scroller.clientHeight);
          progress =
            sectionDistance > 0
              ? clamp01((scroller.scrollTop - sectionTop) / sectionDistance)
              : 0;
        } else {
          const distance = scroller.scrollHeight - scroller.clientHeight;
          progress = distance > 0 ? clamp01(scroller.scrollTop / distance) : 0;
        }
        const eased = progress * progress * (3 - 2 * progress);
        image.style.opacity = String(0.02 + eased * 0.98);
        image.style.filter = `brightness(${0.18 + eased * 0.42}) contrast(${0.94 + eased * 0.18}) saturate(${0.72 + eased * 0.28})`;
        if (typing) {
          typing.style.opacity = String(0.08 + eased * 0.92);
          typing.style.setProperty("--typing-progress", String(eased));
        }
        layer.style.setProperty("--sig-image-progress", String(eased));
      };
      const scheduleDraw = () => {
        if (!animationFrame) animationFrame = window.requestAnimationFrame(draw);
      };
      scroller.addEventListener("scroll", scheduleDraw, { passive: true });
      window.addEventListener("resize", scheduleDraw);
      draw();
      return () => {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        scroller.removeEventListener("scroll", scheduleDraw);
        window.removeEventListener("resize", scheduleDraw);
      };
    }
    if (!scroller || !layer || !video) return;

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
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;

      const rawProgress = reducedMotion.matches ? 0 : getScrollProgress();
      // Front-load visible motion on long scroll tracks while preserving both endpoints.
      const progress = Math.pow(rawProgress, 0.68);
      const targetTime = progress * duration;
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
  }, [rangeRef, scrollerRef, imageSrc]);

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
      {imageSrc ? (
        <>
          <img ref={imageRef} className="sig-scroll-video__media" src={imageSrc} alt="" />
          <div ref={typingRef} className="sig-scroll-video__typing" aria-hidden="true">
            <span>探索・創造・連結</span>
          </div>
        </>
      ) : (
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
      )}
    </div>
  );
}
