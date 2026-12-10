import Spline from "@splinetool/react-spline";

const SCENE_URL = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";
const CREATOR_URL = "https://community.spline.design/file/615b9422-9985-43f6-8593-d7d7bc3b0be1";

export default function SplineNextbot() {
  return (
    <div className="sv-nextbot-frame" role="group" aria-label="Animated NEXBOT robot scene">
      <Spline
        className="sv-nextbot-scene"
        scene={SCENE_URL}
        renderOnDemand={false}
        htmlContentMode="sandbox"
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
