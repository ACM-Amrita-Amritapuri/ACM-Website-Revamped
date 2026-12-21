import Spline from "@splinetool/react-spline";
import { NEXBOT_SCENE_URL } from "@/lib/splineNextbot";
const CREATOR_URL = "https://community.spline.design/file/615b9422-9985-43f6-8593-d7d7bc3b0be1";

export default function SplineNextbot({ onLoad }: { onLoad?: () => void }) {
  return (
    <div
      className="sv-nextbot-frame"
      role="group"
      aria-label="Animated NEXBOT robot scene"
      style={{
        position: "relative",
        width: "min(96vw, 960px)",
        height: "min(74dvh, 760px)",
      }}
    >
      <Spline
        className="sv-nextbot-scene"
        scene={NEXBOT_SCENE_URL}
        renderOnDemand
        htmlContentMode="none"
        {...(onLoad ? { onLoad } : {})}
        style={{ width: "100%", height: "100%" }}
        aria-label="Interactive animated NEXBOT robot"
      />
      <div className="sv-nextbot-credit">
        <a href={CREATOR_URL} target="_blank" rel="noreferrer">
          NEXBOT by @aximoris
        </a>
        <span aria-hidden="true">·</span>
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        <span aria-hidden="true">·</span>
        <a href="https://spline.design/" target="_blank" rel="noreferrer">
          Made with Spline
        </a>
      </div>
    </div>
  );
}
