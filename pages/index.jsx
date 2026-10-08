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
        <title>Searching... | ACM Amritapuri</title>
      </Head>

      {/* Force pure dark mode and hide the Navbar during the animation */}
      <style jsx global>{`
        html, body { background-color: #202124 !important; overflow: hidden !important; margin: 0; padding: 0; }
        header, nav, footer, .navbar { display: none !important; }
      `}</style>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          width: "100vw", height: "100vh", backgroundColor: "#202124",
          zIndex: 2147483647, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
        }}
      >
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }} 
          transition={{ duration: 0.5 }}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "0 20px" }}
        >
          <h2 style={{ color: "#fff", fontSize: "2.5rem", marginBottom: "30px", fontWeight: "600", letterSpacing: "-1px" }}>
            Search
          </h2>

          <div style={{
            display: "flex", alignItems: "center", width: "100%", maxWidth: "500px",
            backgroundColor: "#303134", border: "1px solid #5f6368",
            borderRadius: "30px", padding: "14px 24px",
            boxShadow: isSearching ? "0 1px 6px rgba(32,33,36,.28)" : "none",
            transition: "box-shadow 0.3s ease"
          }}>
            <FiSearch size={20} color="#9aa0a6" style={{ marginRight: "14px" }} />
            <span style={{ color: "#e8eaed", fontSize: "1.1rem", display: "flex", alignItems: "center", fontWeight: "400" }}>
              {text}
              {!isSearching && (
                <motion.span
                  animate={{ opacity: [1, 0] }}
                  transition={{ repeat: Infinity, duration: 0.8 }}
                  style={{ display: "inline-block", width: "2px", height: "20px", backgroundColor: "#8ab4f8", marginLeft: "4px" }}
                />
              )}
            </span>
          </div>

          <div style={{ height: "40px", marginTop: "20px" }}>
            {isSearching && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", gap: "8px" }}>
                {[0, 1, 2].map((i) => (
                  <motion.div key={i} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                    style={{ width: "8px", height: "8px", backgroundColor: "#9aa0a6", borderRadius: "50%" }}
                  />
                ))}
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}