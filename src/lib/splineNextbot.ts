export const NEXBOT_SCENE_URL = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
const NEXBOT_ORIGIN = "https://prod.spline.design";

let sceneBufferPromise: Promise<ArrayBuffer> | null = null;

export function preloadNextbotScene() {
  if (typeof document === "undefined") return;

  if (!document.querySelector('link[data-nextbot-preconnect="true"]')) {
    const preconnect = document.createElement("link");
    preconnect.rel = "preconnect";
    preconnect.href = NEXBOT_ORIGIN;
    preconnect.crossOrigin = "anonymous";
    preconnect.dataset["nextbotPreconnect"] = "true";
    document.head.append(preconnect);
  }

  if (!document.querySelector('link[data-nextbot-scene-preload="true"]')) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.setAttribute("as", "fetch");
    link.crossOrigin = "anonymous";
    link.href = NEXBOT_SCENE_URL;
    link.dataset["nextbotScenePreload"] = "true";
    document.head.append(link);
  }
}

export function fetchNextbotSceneBuffer(): Promise<ArrayBuffer> {
  if (!sceneBufferPromise) {
    sceneBufferPromise = fetch(NEXBOT_SCENE_URL)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch NEXBOT scene (${res.status})`);
        }
        return res.arrayBuffer();
      })
      .catch((error: unknown) => {
        sceneBufferPromise = null;
        throw error;
      });
  }
  return sceneBufferPromise;
}

export function prefetchNextbotAssets() {
  if (import.meta.env.SSR) return;
  preloadNextbotScene();
  void fetchNextbotSceneBuffer().catch(() => {});
  void import("@splinetool/runtime").catch(() => {});
  void import("../components/SplineNextbot").catch(() => {});
}

export function resetNextbotSceneCacheForTests() {
  sceneBufferPromise = null;
}
