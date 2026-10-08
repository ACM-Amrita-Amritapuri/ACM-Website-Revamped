import NetworkEvents from "./NetworkEvents";

const resolveImagePath = (path) => {
  if (!path) return undefined;
  return path.replace(/^\$\{BASE\}/, "");
};

export default function Events({ sig }) {
  const events = (sig.events || []).map(([title, type, date, image, description, gallery], index) => ({
    id: `${sig.id}-${index + 1}`,
    title,
    type,
    date,
    description,
    image: resolveImagePath(image),
    gallery: gallery?.map(resolveImagePath),
  }));

  if (events.length === 0) return null;

  return (
    <section id="events" className="sig-events-section">
      <div className="section-shell">
        <div className="sig-events-heading">
          <p className="section-kicker">{sig.eventsHeadingPlain || "Events"} {sig.eventsHeadingHighlight || ""}</p>
          <h2>Learn <span>together.</span></h2>
          <p>{sig.eventsDescription || "Workshops and events organized by the student interest group."}</p>
        </div>
        <NetworkEvents events={events} />
      </div>
    </section>
  );
}
