import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Hero from '../../components/Hero'
import TataBreach from '../../components/Tatabreach'
import Domains from '../../components/Domains'
import Works from '../../components/Works'
import CyberWorks from '../../components/CyberWorks'
import Explorations from '../../components/Explorations'
import Members from '../../components/Members'
import Events from '../../components/Events'
import Stats from '../../components/Stats'
import Achievements from '../../components/Achievements'
import InternshipsAndPapers from '../../components/papersandinternship'
import WhyJoin from '../../components/WhyJoin'
import Manifesto from '../../components/Manifesto'



const sigs = [
  {
    id: "ai",
    code: "AI / 01",
    title: "Artificial Intelligence",
    text: "Machine learning, applied research, intelligent products, and experiments that turn ambitious ideas into working systems.",
    focus: ["ML foundations", "Applied AI", "Research"]
  },
  {
    id: "cyber",
    code: "CYBER / 02",
    title: "Cybersecurity",
    text: "Offensive and defensive security learned through CTFs, security labs, workshops, and shared investigation.",
    focus: ["CTFs", "Web security", "Forensics"]
  },
  {
    id: "web",
    code: "DEV / 03",
    title: "Web & App",
    text: "Product-minded design and development for useful experiences on the web, mobile devices, and campus.",
    focus: ["Frontend", "Backend", "Mobile"]
  },
  {
    id: "glitch",
    code: "GAME / 04",
    title: "Glitch",
    text: "Game design, creative coding, visual systems, and interactive worlds explored through collaborative jams.",
    focus: ["Unity", "Design", "Creative code"]
  }
];


export default function RecruitmentPage() {
  const router = useRouter() 
  const { sig: sigId } = router.query 

  const [activeSig, setActiveSig] = useState(() => sigs.find((s) => s.id === sigId) || null)

  useEffect(() => {
    if (sigId) {
      setActiveSig(sigs.find((s) => s.id === sigId) || null)
      setTimeout(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        document.documentElement.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }, 50) 
    }
  }, [sigId])

  return (
    <>
      <div className="sig-detail-page">
        <Link href="/sigs" className="sig-back-link">All interest groups</Link>

        {activeSig ? (
          <main>
            <motion.div key={sigId} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.1 }} className="pt-36 sm:pt-40 md:pt-48">
              <Hero sig={activeSig} />
            </motion.div>

            <TataBreach sig={activeSig} />
            <Domains sig={activeSig} />
            <WhyJoin sig={activeSig} />
            {activeSig.id === 'cyber' ? <CyberWorks sig={activeSig} /> : <Works sig={activeSig} />}
            <Explorations sig={activeSig} />
            {activeSig.internships?.length > 0 && <InternshipsAndPapers sig={activeSig} />}
            {activeSig.events?.length > 0 && <Events sig={activeSig} />}
            <Achievements sig={activeSig} />
            <Manifesto sig={activeSig} />
            <Members sig={activeSig} />
            <Stats sig={activeSig} />
          </main>
        ) : (
          <main className="relative z-10 min-h-screen flex flex-col items-center justify-center gap-6 text-center px-6">
            <p className="text-white/70 font-retro uppercase tracking-widest text-sm">No SIG selected.</p>
          </main>
        )}
      </div>
    </>
  )
}