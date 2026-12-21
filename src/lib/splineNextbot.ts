export const NEXBOT_SCENE_URL = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";

export function preloadNextbotScene() {
  if (typeof document === "undefined") return;
  if (document.querySelector('link[data-nextbot-scene-preload="true"]')) return;

  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "fetch";
  link.crossOrigin = "anonymous";
  link.href = NEXBOT_SCENE_URL;
  link.dataset["nextbotScenePreload"] = "true";
  document.head.append(link);
}
