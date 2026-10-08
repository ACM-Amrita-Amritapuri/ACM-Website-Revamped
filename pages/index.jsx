import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
// import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { FiArrowUpRight, FiCode, FiCpu, FiLayers, FiLock } from "react-icons/fi";
import { HiArrowRight } from "react-icons/hi2";
import HeroScene from "../components/HeroScene";

const achievements = [
  { value: "08", label: "Hackathon awards" },
  { value: "100+", label: "Projects shipped" },
  { value: "26", label: "Events hosted" },
  { value: "08", label: "Research papers" },
];

const groups = [
  { number: "01", title: "Artificial Intelligence", short: "AI / ML", text: "Intelligent systems, research, and ambitious experiments turned into real products.", Icon: FiCpu },
  { number: "02", title: "Cybersecurity", short: "CYBER", text: "Offensive and defensive security through CTFs, workshops, and hands-on challenges.", Icon: FiLock },
  { number: "03", title: "Web & App", short: "DEV", text: "Useful digital experiences built with modern tools and a product-first mindset.", Icon: FiCode },
  { number: "04", title: "Game Development", short: "GAME", text: "Stories and mechanics brought to life through game jams and creative code.", Icon: FiLayers },
];

const highlights = [
  { tag: "National stage", title: "Adversary CTF winners at c0c0n", meta: "SIG Cyber · 2023", accent: "01" },
  { tag: "Competitive coding", title: "ICPC Asia-West regional finalists", meta: "Team ACM Amritapuri", accent: "02" },
  { tag: "Innovation", title: "Two teams awarded at Smart India Hackathon", meta: "Student Projects · 2022", accent: "03" },
];

const reveal = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } } };

export default function Home() {
  return (
    <>
      <Head>
        <title>ACM Amritapuri — Built by students, for students</title>
        <meta name="description" content="The ACM Amritapuri student community connects people who learn, build, research, and share technology." />
      </Head>

      <div className="hero-band">
      <section className="hero section-shell">
        <div className="hero-copy">
          <motion.div initial="hidden" animate="show" variants={reveal}>
            <span className="eyebrow"><i /> ACM Student Chapter · Amritapuri</span>
            <h1>Built by students,<br /><span>for students.</span></h1>
            <p>A student-led community to connect, learn, build, and share technology with people who are curious about what comes next.</p>
          </motion.div>
        </div>
        <figure className="hero-visual">
          <Image src="/assets/ACM-Pics/team-photo.jpg" alt="ACM Amritapuri student chapter" fill sizes="(max-width: 960px) 100vw, 520px" priority style={{ objectFit: "cover" }} />
          <figcaption>Amritapuri Student Chapter</figcaption>
        </figure>
      </section>
      </div>

      <section className="home-labs">
        <div className="section-shell">
          <div className="section-heading light">
            <div>
              <p className="section-kicker">Student interest groups</p>
              <h2>Find your<br /><span>community.</span></h2>
            </div>
            <p>Small focused communities where beginners and experienced builders learn side by side by making things.</p>
          </div>
          <div className="lab-grid">
            {labs.map((lab) => (
              <Link href={`/sigs/${lab.id}`} className="lab-card" key={lab.id}>
                <small>{lab.code}</small>
                <h3>{lab.title}</h3>
                <p>{lab.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-gallery-section">
        <div className="section-shell home-gallery-inner">
          <div className="home-gallery-copy">
            <p className="section-kicker">Life at ACM Amritapuri</p>
            <h2>People make<br /><span>the moments.</span></h2>
            <p>Workshops, chapter gatherings, and shared projects—these are a few moments from our community.</p>
          </div>
          <PhotoStackGallery photos={galleryPhotos} />
        </div>
      </section>

      <section className="achievements" id="achievements">
        <div className="section-shell">
          <div className="section-heading light">
            <div>
              <p className="section-kicker">Chapter achievements</p>
              <h2>Learning that<br /><span>leaves a mark.</span></h2>
            </div>
            <p>Our members compete, publish, ship, and represent the chapter on stages beyond campus.</p>
          </div>
          <div className="highlight-list">
            {highlights.map((item) => (
              <article key={item.title}>
                <span className="highlight-index">{item.accent}</span>
                <div><span className="tag">{item.tag}</span><h3>{item.title}</h3><p>{item.meta}</p></div>
              </article>
            ))}
          </div>
          <Link href="/achievements" className="text-link">More achievements <FiArrowUpRight /></Link>
        </div>
      </section>

      <section className="home-events-section section-shell">
        <div>
          <p className="section-kicker">Together, in person</p>
          <h2>Make something<br /><span>with others.</span></h2>
        </div>
        <p>Explore hackathons, outreach programs, and workshops organized by the chapter.</p>
        <Link href="/events" className="text-link">Explore events <FiArrowUpRight /></Link>
      </section>
    </>
  );
}