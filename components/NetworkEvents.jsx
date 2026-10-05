import { useState } from "react";
import Image from "next/image";
import { FiArrowUpRight, FiX } from "react-icons/fi";

const positions = [
  { left: "23%", top: "25%" },
  { left: "77%", top: "25%" },
  { left: "23%", top: "75%" },
  { left: "77%", top: "75%" },
];

export default function NetworkEvents({ events }) {
  const [selectedId, setSelectedId] = useState(null);
  const selectedEvent = events.find((event) => event.id === selectedId);

  return (
    <div className="event-network">
      <div className="event-network-map" aria-label="Select an event to view its details">
        <svg className="event-network-lines" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M23 25H77M23 75H77M23 25L23 75M77 25L77 75M23 25L77 75M77 25L23 75" />
        </svg>
        {events.map((event, index) => {
          const Icon = event.Icon;
          return (
            <button
              type="button"
              className={`event-network-node${selectedId === event.id ? " is-selected" : ""}`}
              style={positions[index % positions.length]}
              key={event.id}
              onClick={() => setSelectedId(event.id)}
              aria-pressed={selectedId === event.id}
              aria-label={`View details for ${event.title}`}
            >
              {Icon && <Icon aria-hidden="true" />}
              <span className="event-network-number">{event.id}</span>
              <span className="event-network-title">{event.title}</span>
            </button>
          );
        })}
      </div>

      {selectedEvent && (
        <section
          className="event-detail-panel"
          aria-labelledby={`event-title-${selectedEvent.id}`}
          aria-live="polite"
        >
          <div className="event-detail-heading">
            <div>
              <p className="event-detail-type">{selectedEvent.type}</p>
              <h2 id={`event-title-${selectedEvent.id}`}>{selectedEvent.title}</h2>
            </div>
            <button
              type="button"
              className="event-detail-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close event details"
            >
              <FiX aria-hidden="true" />
            </button>
          </div>
          <dl className="event-detail-facts">
            {selectedEvent.date && <div><dt>Date</dt><dd>{selectedEvent.date}</dd></div>}
            {selectedEvent.year && <div><dt>Year</dt><dd>{selectedEvent.year}</dd></div>}
            {selectedEvent.format && <div><dt>Format</dt><dd>{selectedEvent.format}</dd></div>}
            {selectedEvent.audience && <div><dt>Audience</dt><dd>{selectedEvent.audience}</dd></div>}
          </dl>
          {selectedEvent.description && <p className="event-detail-description">{selectedEvent.description}</p>}
          {selectedEvent.image && (
            <div className="event-detail-image">
              <Image src={selectedEvent.image} alt={`${selectedEvent.title} event`} width={960} height={540} />
            </div>
          )}
          {selectedEvent.gallery?.length > 0 && (
            <div className="event-detail-gallery">
              {selectedEvent.gallery.map((image, index) => (
                <Image key={image} src={image} alt={`${selectedEvent.title} photo ${index + 1}`} width={320} height={220} />
              ))}
            </div>
          )}
          {selectedEvent.tags?.length > 0 && (
            <ul className="event-detail-tags">
              {selectedEvent.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}
          {selectedEvent.href && (
            <a
              className="event-detail-link"
              href={selectedEvent.href}
              target={selectedEvent.href.startsWith("http") ? "_blank" : undefined}
              rel={selectedEvent.href.startsWith("http") ? "noreferrer" : undefined}
            >
              Visit event page <FiArrowUpRight aria-hidden="true" />
            </a>
          )}
        </section>
      )}
    </div>
  );
}
