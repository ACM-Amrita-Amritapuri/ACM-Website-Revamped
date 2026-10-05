import { motion } from "framer-motion";
import Link from "next/link";

export default function Hero({ sig }) {
  return (
    <section id="home" className="sig-hero">
      <motion.div
        className="sig-hero-content"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <img
          src="/assets/acm-amritapuri-logo.png"
          alt="ACM Amritapuri"
          className="sig-hero-logo"
        />
        <p className="sig-hero-eyebrow">ACM Amritapuri · {sig.fullName || sig.name}</p>
        <h1>{sig.heroTitle || sig.fullName || sig.name}</h1>
        <p className="sig-hero-description">{sig.description}</p>
        <div className="sig-hero-actions">
          <a href="#works">Explore projects</a>
          <a href={`mailto:${sig.email || "acmchapter@am.amrita.edu"}`}>Contact the group</a>
        </div>
      </motion.div>
    </section>
  );
}
