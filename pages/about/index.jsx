import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

const sigs = [
  {
    id: "ai",
    title: "Artificial Intelligence",
    desc: "Machine learning, applied research, and ambitious prototypes built into working tools.",
    wins: [
      "Research-driven experiments",
      "Applied prototype systems",
      "Workshop-led learning loops",
    ],
  },
  {
    id: "cyber",
    title: "Cybersecurity",
    desc: "Hands-on security practice through labs, capture-the-flag challenges, and shared investigation.",
    wins: [
      "CTF and reverse engineering",
      "Secure development habits",
      "Threat modeling and defense",
    ],
  },
  {
    id: "web",
    title: "Web & App",
    desc: "Product-minded interfaces, clean engineering, and user-centered software built for real audiences.",
    wins: [
      "Full-stack product builds",
      "Accessible interfaces",
      "Campus-first problem solving",
    ],
  },
  {
    id: "glitch",
    title: "Glitch",
    desc: "Creative coding, game design, and interactive experiences where exploration and iteration thrive.",
    wins: [
      "Creative experimentation",
      "Rapid prototyping",
      "Collaborative design jams",
    ],
  },
];

export default function About() {
  const [active, setActive] = useState(0);

  return (
    <div className="subpage about-page min-h-screen bg-[#020204] text-white">
      
      {/* 
        This style block forces the new theme colors onto your existing custom CSS classes 
        so the old orange/yellow theme stops taking over the bottom half of the page.
      */}
      <style dangerouslySetInnerHTML={{__html: `
        .about-page .section-kicker,
        .about-page .subpage-intro b { 
          color: #D6C507 !important;
        }
        .about-page h1 span {
          color: #D6C507 !important;
          background: none !important;
          -webkit-text-fill-color: #D6C507 !important;
        }
        .about-page .photo-code {
          color: #D6C507 !important;
        }
        .about-page .about-metrics strong {
          background: none !important;
          color: #D6C507 !important;
          -webkit-text-fill-color: #D6C507 !important;
        }
        .about-page .console-tabs button.active {
          color: #D6C507 !important;
          border-left-color: #D6C507 !important;
          border-bottom-color: #D6C507 !important;
        }
        .about-page .console-panel i { 
          color: #D6C507 !important;
        }
      `}} />

      <section className="subpage-hero section-shell">
        <div>
          <p className="section-kicker tracking-[0.3em]">[ Identity / chapter 001 ]</p>
          <motion.h1 initial={{opacity:0,y:25}} animate={{opacity:1,y:0}}>
            Built by the<br />
            <span>
              terminally curious.
            </span>
          </motion.h1>
        </div>
        <div className="subpage-intro">
          <b className="tracking-widest block mb-2">ACM · AMRITAPURI</b>
          <p className="text-neutral-400">
            We are a student-led computing community built around self-education, shared ambition, and making ideas real together.
          </p>
        </div>
      </section>
      
      <section className="about-visual section-shell">
        <div className="about-photo">
          <Image src="/group.png" alt="The ACM Amritapuri community" fill sizes="100vw" priority />
          <div className="photo-code bg-[#020204]/80 backdrop-blur-sm px-3 py-1">
            COMMUNITY_FRAME / 2024
          </div>
        </div>
      </section>
      
      <section className="about-metrics section-shell">
        {[["03+","Years building"],["89+","Active members"],["100+","Projects"],["26","Events hosted"],["08","Papers published"]].map(([value,label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span className="text-neutral-400 uppercase tracking-widest">{label}</span>
          </div>
        ))}
      </section>
      
      <section className="sig-console section-shell">
        <div className="console-tabs">
          {sigs.map((sig,i) => (
            <button 
              className={`${active === i ? "active" : "text-neutral-500 hover:text-neutral-300"} transition-colors`} 
              onClick={() => setActive(i)} 
              key={sig.title}
            >
              <small className="opacity-70">{sig.id}</small>
              {sig.title}
            </button>
          ))}
        </div>
        
        <AnimatePresence mode="wait">
          <motion.div key={active} className="console-panel" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
            <p className="section-kicker tracking-widest">[ Active frequency ]</p>
            <h2 className="text-white">{sigs[active].title}</h2>
            <p className="text-neutral-400">{sigs[active].desc}</p>
            <div>
              {sigs[active].wins.map((win,i) => (
                <span key={win} className="text-neutral-300 flex items-center gap-3">
                  <i className="font-mono not-italic">0{i+1}</i>
                  {win}
                </span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
      
    </div>
  );
}