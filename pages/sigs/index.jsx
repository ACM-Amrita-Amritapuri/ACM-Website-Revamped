import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

const sigs = [
  {
    id: "ai",
    code: "AI / 01",
    title: "Artificial Intelligence",
    text: "Machine learning, applied research, intelligent products, and experiments that turn ambitious ideas into working systems.",
  },
  {
    id: "cyber",
    code: "CYBER / 02",
    title: "Cybersecurity",
    text: "Offensive and defensive security learned through CTFs, security labs, workshops, and shared investigation.",
  },
  {
    id: "web",
    code: "DEV / 03",
    title: "Web & App",
    text: "Product-minded design and development for useful experiences on the web, mobile devices, and campus.",
  },
  {
    id: "glitch",
    code: "GAME / 04",
    title: "Glitch",
    text: "Game design, creative coding, visual systems, and interactive worlds explored through collaborative jams.",
  },
];

export default function Sigs() {
  return (
    <div className="subpage sigs-page">
      <section className="subpage-hero compact section-shell">
        <div>
          <p className="section-kicker">[ Student interest groups ]</p>
          <h1>Pick a signal.<br /><span>Go deeper.</span></h1>
        </div>
        <div className="subpage-intro">
          <b>FOUR ACTIVE LABS</b>
          <p>Small focused communities where beginners and experienced builders learn side by side by making things.</p>
        </div>
      </section>

      <section className="section-shell">
        <div className="lab-grid">
          {sigs.map((sig) => (
            <Link href={`/sigs/${sig.id}`} className="lab-card" key={sig.id}>
              <small>{sig.code}</small>
              <h3>{sig.title} <FiArrowUpRight /></h3>
              <p>{sig.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
