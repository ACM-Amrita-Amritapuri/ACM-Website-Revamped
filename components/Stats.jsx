import { useRef, useState, useEffect } from 'react'
import { motion, useInView } from 'framer-motion'

const baseStats = [
  ['Active Members', 'Students training and building together'],
  ['Missions Shipped', 'Projects, writeups, designs, and demos'],
  ['Workshops', 'Hands-on sessions for beginners'],
  ['Challenge Wins', 'Hackathons, contests, CTFs, and showcases'],
]

function useCountUp(target, active, duration = 1600) {
  const [value, setValue] = useState(0)
  const rafRef = useRef(null)

  useEffect(() => {
    if (!active) return
    let startTs
    const step = (ts) => {
      if (startTs === undefined) startTs = ts
      const progress = Math.min((ts - startTs) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * target))
      if (progress < 1) rafRef.current = requestAnimationFrame(step)
    }
    setValue(0)
    rafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafRef.current)
  }, [active, target, duration])

  return value
}

export default function Stats({ sig }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: false, margin: '-100px' })
  
  // Safely grab the length just in case id is missing
  const seed = sig.id?.length || 0 
  
  const stats = [
    { num: 35 + seed * 3, suffix: '+', label: baseStats[0][0], description: baseStats[0][1] },
    
    // Fixed: Added ?. and || 0 to prevent crashing if projects array is missing
    { num: 12 + (sig.projects?.length || 0) * 4, suffix: '+', label: baseStats[1][0], description: baseStats[1][1] },
    
    // Fixed: Added ?. and || 0 to prevent crashing if events array is missing
    { num: 8 + (sig.events?.length || 0) * 3, suffix: '+', label: baseStats[2][0], description: baseStats[2][1] },
    
    { num: 3 + seed, suffix: '', label: baseStats[3][0], description: baseStats[3][1] },
  ]

  return (
    // Changed bg-bg and border to transparent/glass theme
    <section id="stats" className="border-t border-white/10 relative z-10 py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10 lg:px-16">
        <motion.div
          className="mb-12 text-center md:mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <div className="mb-4 flex items-center justify-center gap-3">
            <div className="h-px w-8 bg-sky-500/50" />
            <span className="text-xs font-bold uppercase tracking-[0.3em] text-sky-500 font-retro">METRICS</span>
            <div className="h-px w-8 bg-sky-500/50" />
          </div>
          <h2 className="text-4xl font-extrabold uppercase leading-tight text-neutral-200 font-display md:text-5xl">
            {/* Added fallback to sig.title if shortName is missing */}
            {sig.shortName || sig.title} telemetry <span className="bg-gradient-to-r from-sky-500 to-teal-400 bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(198,219,231,0.4)]">recorded</span>
          </h2>
        </motion.div>

        {/* Changed divider lines to white/10 */}
        <div ref={ref} className="grid grid-cols-2 gap-10 md:grid-cols-4 md:divide-x md:divide-white/10 md:gap-0">
          {stats.map((stat, i) => (
            <StatItem key={`${sig.id}-${stat.label}`} stat={stat} index={i} inView={inView} />
          ))}
        </div>
      </div>
    </section>
  )
}

function StatItem({ stat, index, inView }) {
  const count = useCountUp(stat.num, inView)
  return (
    <motion.div
      className="flex flex-col items-center text-center md:px-6 lg:px-10"
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, delay: index * 0.15, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <span
        className="mb-3 text-6xl leading-none font-retro tabular-nums md:text-7xl drop-shadow-[0_0_20px_rgba(198,219,231,0.4)]"
        style={{
          // Changed number gradient to Orange/Amber
          background: 'linear-gradient(90deg, #c6dbe7 0%, #5a7d8c 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        {count}{stat.suffix}
      </span>
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-sky-500 font-retro">
        {stat.label}
      </p>
      <p className="max-w-[180px] text-xs leading-relaxed text-neutral-400 font-body">
        {stat.description}
      </p>
    </motion.div>
  )
}