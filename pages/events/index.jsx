import { chapterEvents } from "../../data/chapterEvents";
import NetworkEvents from "../../components/NetworkEvents";

export default function Events() {
  return (
    <div className="subpage events-page">
      <section className="events-page-heading section-shell">
        <p className="section-kicker">ACM Amritapuri</p>
        <h1>Events bring<br /><span>us together.</span></h1>
        <p>Workshops, hackathons, and learning experiences built by and for our community.</p>
      </section>
      <section className="events-network-section section-shell" aria-label="Chapter events">
        <NetworkEvents events={chapterEvents} />
      </section>
    </div>
  );
}
