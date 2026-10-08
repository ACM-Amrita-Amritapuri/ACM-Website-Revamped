import { useState } from "react";
import { useEffect } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import PersonCard from "../../components/PersonCard";

const alumni = {
  "2025-26": [
    { name: "Vasu", role: "Chair / Cyber Lead", image: "/vasu.png", linkedin: "https://www.linkedin.com/in/vasudevb25/", github: "https://github.com/vasudevb25" },
    { name: "Johan Rajesh", role: "Vice Chair / App & Web Head", image: "/johan.png" },
    { name: "Abinav Manoj", role: "Vice Chair", image: "/abhinav2.png" },
    { name: "Ananthakrishnan S", role: "Webmaster / Treasurer", image: "/ananthan.png" },
    { name: "Keerthana", role: "Secretary", image: "/keerthana.png" },
    { name: "Advyth", role: "AI Lead", image: "/advyth1.png" },
    { name: "Vaishnav", role: "App Development Lead", image: "/vasihnav2.png" },
    { name: "Ghanasyam", role: "Web Development Lead", image: "/shyam.png" },
    { name: "Abhinav G Nair", role: "Glitch Lead", image: "/abhinavglitch.jpeg" },
    { name: "Aditi S", role: "Media Lead", image: "/aditi.png" },
  ],
  "2024-25": [
    { name: "Akhil Menon M", role: "Alumni Advisor", image: "/akhil.jpg", linkedin: "https://www.linkedin.com/in/akhil-m3non/", github: "https://github.com/muuduuu" },
    { name: "Hari G Narayan", role: "Alumni Advisor", image: "/hari blow.jpg" },
    { name: "Gowri P Shenoy", role: "Alumni Advisor", image: "/gps 2.jpg" },
    { name: "Ajan S", role: "Alumni Advisor", image: "/ajan.jpg" },
    { name: "Lokesh Yarramallu", role: "Alumni Advisor", image: "/lokesh.jpg" },
    { name: "Surya Kiran", role: "Alumni Advisor", image: "/surya.jpeg" },
    { name: "Navneeth N", role: "Alumni Advisor", image: "/Navneeth.jpeg" },
  ],
  "2023-24": [
    { name: "Adithya S Nair", role: "Chair", image: "/adithya.png" },
    { name: "Akarsh S Nair", role: "Vice Chair", image: "/akarsh2.png" },
    { name: "Aadithyan Raju", role: "Secretary", image: "/Aadithyanraju.jpeg" },
    { name: "Dhruv R Krishnan", role: "SIG AI Lead", image: "/dhruvrk.jpg" },
    { name: "A P Krishna", role: "SIG AI Co-Lead", image: "/krishna.jpeg" },
    { name: "Maanav Thalapilly", role: "SIG CP Lead", image: "/maanav.png" },
    { name: "Kisor G", role: "SIG Glitch Lead", image: "/kisore.jpg" },
    { name: "Athul Gireesh", role: "Social Media Manager", image: "/athul.png" },
    { name: "Gautham Krishna", role: "Design Lead", image: "/gautham.png" },
    { name: "Ashwin Sabu", role: "Design Co-Lead", image: "/ashwinsabu.png" },
  ],
  "2022-23": [
    { name: "R Neeraja Anand", role: "AI Lead", image: "/neeraja.jpg" },
    { name: "Aby Stalin", role: "Creative Head", image: "/aby.jpg" },
    { name: "Sudhin S", role: "Competitive Programming Lead", image: "/sudhin.jpg" },
    { name: "Akhil S Kumar", role: "Web Lead", image: "/akhil-s-kumar.png" },
    { name: "Vipin Venu", role: "Cybersecurity Lead", image: "/vipin.jpg" },
  ],
};

export default function Alumni() {
  const years = Object.keys(alumni);
  const [year, setYear] = useState(years[0]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(4);
  const members = alumni[year];
  const totalPages = Math.max(1, Math.ceil(members.length / pageSize));
  const visibleMembers = members.slice(page * pageSize, (page + 1) * pageSize);

  useEffect(() => {
    const updatePageSize = () => {
      setPageSize(window.innerWidth <= 580 ? 1 : window.innerWidth <= 900 ? 2 : 4);
    };
    updatePageSize();
    window.addEventListener("resize", updatePageSize);
    return () => window.removeEventListener("resize", updatePageSize);
  }, []);

  useEffect(() => {
    setPage(0);
  }, [year, pageSize]);

  const goToPage = (nextPage) => {
    setPage(Math.min(Math.max(nextPage, 0), totalPages - 1));
  };

  return <div className="subpage people-clean-page">
    <section className="people-hero section-shell">
      <h1>Once ACM.<br/><span>Always ACM.</span></h1>
      <div><p>The builders and leaders who shaped each chapter era and carried that energy into what came next.</p></div>
    </section>
    <section className="alumni-destinations section-shell">
      <div className="alumni-destinations-copy">
        <p className="section-kicker">Alumni destinations</p>
        <h2>From our chapter<br/>to <span>new teams.</span></h2>
        <p>Our alumni carry their experience into technology, consulting, automotive, and research organizations.</p>
      </div>
      <div className="alumni-network" aria-label="Fields where alumni work">
        <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50L22 25M50 50L78 25M50 50L22 75M50 50L78 75" /></svg>
        <div className="alumni-network-center">
          <Image src="/alumni-companies.png" alt="Organization logos where ACM Amritapuri alumni work" width={443} height={231} sizes="(max-width: 900px) 80vw, 360px" priority />
        </div>
        <span className="alumni-network-node alumni-node-tech">Technology</span>
        <span className="alumni-network-node alumni-node-consulting">Consulting</span>
        <span className="alumni-network-node alumni-node-auto">Automotive</span>
        <span className="alumni-network-node alumni-node-research">Research</span>
      </div>
    </section>
    <div className="year-switcher alumni-year-switcher section-shell" role="tablist" aria-label="Alumni year">
      {years.map(y => <button role="tab" aria-selected={year === y} className={year === y ? "active" : ""} onClick={() => setYear(y)} key={y}><small>COHORT</small><strong>{y}</strong><span>{String(alumni[y].length).padStart(2, "0")}</span></button>)}
    </div>
    <div className="alumni-members section-shell">
      <div className="alumni-slider-meta">
        <span>MEMBERS / {String(members.length).padStart(2, "0")}</span>
        <span aria-live="polite">{String(page + 1).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}</span>
      </div>
      <AnimatePresence mode="wait"><motion.section key={`${year}-${page}-${pageSize}`} className="people-grid alumni-grid" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.45 }}>
        {visibleMembers.map((person, i) => <PersonCard person={person} index={page * pageSize + i} key={person.name}/>)}
      </motion.section></AnimatePresence>
      <div className="alumni-slider-controls">
        <button type="button" aria-label="Previous alumni members" disabled={page === 0} onClick={() => goToPage(page - 1)}><FiArrowLeft /></button>
        <button type="button" aria-label="Next alumni members" disabled={page === totalPages - 1} onClick={() => goToPage(page + 1)}><FiArrowRight /></button>
      </div>
    </div>
  </div>;
}
