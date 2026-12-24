export type SigKey = "sig-ai" | "sig-web" | "sig-cyber" | "sig-glitch";

export type SigDomain = {
  title: string;
  desc: string;
  tags: string[];
};

export type SigProject = {
  title: string;
  desc: string;
  tags: string[];
};

export type SigEventItem = {
  title: string;
  kind: string;
  date: string;
  summary?: string;
};

export type SigInternship = {
  company: string;
  role: string;
  person: string;
};

export type SigPaper = {
  title: string;
  venue: string;
  year: string;
  author?: string;
};

export type SigMember = {
  name: string;
  tier: "Core" | "Member";
  role?: string;
  specialty?: string;
  photo?: string;
  photoPosition?: string;
  photoScale?: number;
  photoOrigin?: string;
};

const TEAM_PHOTOS: Record<string, string> = {
  "anaswara a": "/team/anashwara.webp",
  sanjay: "/team/sanjay.webp",
  "nishanth d": "/team/nishanth.webp",
  sreelaya: "/team/sreelaya.webp",
  "punit raveendran": "/team/punit.webp",
  punit: "/team/punit.webp",
  "sai anand": "/team/sai-anand.jpg",
  semin: "/team/semin.webp",
  monish: "/team/mounish.webp",
  mounish: "/team/mounish.webp",
  "mohith dande": "/team/ai-mohith.jpg",
  mohith: "/team/ai-mohith.jpg",
  "ashwani nanda": "/team/web-ashwani-nanda.jpg",
  "devu manoj": "/team/web-devu-manoj.jpg",
  "sriha gara": "/team/web-sriha-gara.jpg",
  varshith: "/team/web-varshith.jpg",
  "koushik gopathi": "/team/web-koushik-gopathi.jpg",
  "gowri menon": "/team/web-gowri-menon.jpg",
  poonguzhali: "/team/poonguzhaly.webp",
  "anirudh suresh": "/team/anirudh.webp",
  "raj mohith": "/team/rajmohith.webp",
  tenisha: "/team/tenisha.webp",
  "lokesh y": "/team/lokesh.webp",
  "abhinav m": "/team/abhinav2.webp",
  "johan rajesh": "/team/johan.webp",
  "anantha krishnan": "/team/ananthan.webp",
  vasudev: "/team/vasu.webp",
  "akhil menon": "/team/akhil.webp",
  "aadithyan raju": "/team/aadithyanraju.webp",
  "vipin venu": "/team/vipin.webp",
};

/** Returns the `/team/*.webp` portrait URL for a SIG member or alumnus if available. */
export function getTeamPhoto(name: string): string | undefined {
  return TEAM_PHOTOS[name.trim().toLowerCase()];
}

export type SigBenefit = {
  title: string;
  desc: string;
};

export type SigStory = {
  eyebrow: string;
  title: string;
  points: string[];
  paragraphs: string[];
  stats?: Array<{ value: string; label: string }>;
};

export type SigGroup = {
  id: SigKey;
  code: string;
  title: string;
  subtitle: string;
  fullName: string;
  selectorTitle: string;
  selectorHint: string;
  signal: string;
  tagline: string;
  email: string;
  marquee: string;
  words: string[];
  image: string;
  video: string;
  desc: string;
  details: string;
  focus: string[];
  wins: string[];
  heroStory: {
    eyebrow: string;
    title: string;
    lines: string[];
    closing: string;
  };
  briefing?: SigStory;
  domainsHeading: [string, string];
  domainsDescription: string;
  domains: SigDomain[];
  explorations?: {
    eyebrow: string;
    heading: [string, string];
    description: string;
    items: SigProject[];
  };
  projects: SigProject[];
  events: SigEventItem[];
  internships: SigInternship[];
  papers: SigPaper[];
  achievementsPeople?: Array<{ name: string; role: string; company: string }>;
  competitionWins: string[];
  hackathonNote?: string;
  members: SigMember[];
  whyJoin: {
    eyebrow: string;
    title: string;
    description: string;
    benefits: SigBenefit[];
  };
  arsenal?: string[];
  endgame?: string[];
  showcase: {
    wordmark: [string, string];
    navLabels: [string, string, string];
    landingKicker: string;
    landingTitle: [string, string];
    intro: string;
    projectTitle: [string, string];
    sphereLabel: [string, string];
    captureTitle: [string, string];
    magnifierLabel: [string, string];
    horizonTitle: [string, string];
    passTitle: [string, string];
    closeTitle: [string, string];
  };
};

const SIG_GROUPS_IN_SOURCE_ORDER: SigGroup[] = [
  {
    id: "sig-ai",
    code: "AI / 01",
    title: "SIG AI",
    subtitle: "Artificial Intelligence",
    fullName: "Artificial Intelligence",
    selectorTitle: "AI Lab",
    selectorHint: "Psychic models",
    signal: "PSYCHIC MODEL LAB",
    tagline: "Teach machines to notice the strange.",
    email: "acmchapter@am.amrita.edu",
    marquee: "AI SIG - TRAIN THE SIGNAL - ",
    words: ["models", "datasets", "predictions", "neural nets", "agents"],
    image: "/sigs/sig-ai-card.png",
    video: "/sigs/sig-ai-card.png",
    desc: "Explore machine learning from beginner-friendly notebooks to vision, NLP, and deployable AI tools.",
    details:
      "From first models to research-grade systems — experiment, break things, and understand how AI works under the hood.",
    focus: [
      "GenAI & LLMs",
      "Reinforcement & Quantum AI",
      "NLP & Voice AI",
      "Computer Vision",
      "Robotics & Embodied AI",
    ],
    details:
      "From first models to research-grade systems — experiment, break things, and understand how AI works under the hood.",
    focus: [
      "GenAI & LLMs",
      "Reinforcement & Quantum AI",
      "NLP & Voice AI",
      "Computer Vision",
      "Robotics & Embodied AI",
    ],
    wins: [
      "ICVGIP 2025: Lightweight Vision Transformers for Edge Devices",
      "ACL Student Workshop: Attention Sparsity in Low-Resource NLP",
      "16+ internships at Amazon, Siemens, SurveySparrow, Litmus7 & CCMB-Lacones",
    ],
    heroStory: {
      eyebrow: "ACM AMRITAPURI · AI SIG",
      title: "Psychic Model Lab",
      lines: [
        "Explore machine learning from beginner-friendly notebooks to vision, NLP, and deployable AI tools.",
        "From LLMs and autonomous agents to robotics and computer vision.",
      ],
      closing: "Teach machines to notice the strange.",
    },
    briefing: {
      eyebrow: "WHY JOIN AI",
      title: "From first models to research-grade systems",
      points: [
        "Build Real AI Systems",
        "Work on What's Next",
        "Learn by Breaking Things",
        "Research + Engineering Blend",
      ],
      points: [
        "Build Real AI Systems",
        "Work on What's Next",
        "Learn by Breaking Things",
        "Research + Engineering Blend",
      ],
      paragraphs: [
        "Go beyond notebooks and actually ship models as usable tools — APIs, assistants, and intelligent systems people can interact with.",
        "Read papers, reproduce ideas, and leave with experiments and GitHub work that prove what you can build.",
      ],
    },
    domainsHeading: ["AI Domains", "& Labs"],
    domainsDescription:
      "Five specialized tracks bridging deep learning research, language systems, computer vision, and embodied robotics.",
    domainsDescription:
      "Five specialized tracks bridging deep learning research, language systems, computer vision, and embodied robotics.",
    domains: [
      {
        title: "GenAI & LLMs",
        desc: "Build and experiment with large language models, prompting, RAG systems, and agentic workflows.",
        tags: ["LLMs", "RAG", "LangChain", "OpenAI"],
      },
      {
        title: "Reinforcement & Quantum AI",
        desc: "Explore decision-making agents and emerging quantum approaches to optimization and learning.",
        tags: ["RL", "Gym", "Q-Learning", "Quantum"],
      },
      {
        title: "NLP & Voice AI",
        desc: "Work on language understanding, speech systems, and conversational AI pipelines.",
        tags: ["NLP", "Speech", "Transformers", "Whisper"],
      },
      {
        title: "Computer Vision",
        desc: "Design models that understand images and video for real-world applications.",
        tags: ["PyTorch", "OpenCV", "CNNs", "YOLO"],
      },
      {
        title: "Robotics & Embodied AI",
        desc: "Bridge AI with the physical world through robotics, sensors, and control systems.",
        tags: ["ROS", "Sensors", "Control", "Embedded"],
      },
    ],
    explorations: {
      eyebrow: "PSYCHIC LAB",
      heading: ["Model", "Anomalies"],
      description:
        "The experiments that never made it to a paper — LLM hacks, agent loops, vision chaos, and late-night notebook runs.",
      description:
        "The experiments that never made it to a paper — LLM hacks, agent loops, vision chaos, and late-night notebook runs.",
      items: [
        {
          title: "LLM Playground",
          desc: "Tried to break, bend, and outsmart language models with prompts, tools, and edge cases.",
          tags: ["LLMs", "Prompting"],
        },
        {
          title: "Agent Experiments",
          desc: "Built small autonomous agents that sometimes worked and sometimes did their own thing.",
          tags: ["Agents", "RAG"],
        },
        {
          title: "Vision Chaos",
          desc: "Made models see things in images that humans missed — and sometimes hallucinated.",
          tags: ["CV", "PyTorch"],
        },
        {
          title: "Voice Lab",
          desc: "Turned speech into commands, conversations, and occasionally confusion.",
          tags: ["Speech", "NLP"],
        },
        {
          title: "RL Sandbox",
          desc: "Watched agents learn, fail, retry, and eventually figure things out on their own.",
          tags: ["RL", "Gym"],
        },
        {
          title: "Quantum Curiosity",
          desc: "Explored what happens when quantum ideas meet machine learning.",
          tags: ["Quantum", "ML"],
        },
        {
          title: "LLM Playground",
          desc: "Tried to break, bend, and outsmart language models with prompts, tools, and edge cases.",
          tags: ["LLMs", "Prompting"],
        },
        {
          title: "Agent Experiments",
          desc: "Built small autonomous agents that sometimes worked and sometimes did their own thing.",
          tags: ["Agents", "RAG"],
        },
        {
          title: "Vision Chaos",
          desc: "Made models see things in images that humans missed — and sometimes hallucinated.",
          tags: ["CV", "PyTorch"],
        },
        {
          title: "Voice Lab",
          desc: "Turned speech into commands, conversations, and occasionally confusion.",
          tags: ["Speech", "NLP"],
        },
        {
          title: "RL Sandbox",
          desc: "Watched agents learn, fail, retry, and eventually figure things out on their own.",
          tags: ["RL", "Gym"],
        },
        {
          title: "Quantum Curiosity",
          desc: "Explored what happens when quantum ideas meet machine learning.",
          tags: ["Quantum", "ML"],
        },
      ],
    },
    projects: [
      {
        title: "LLM Playground",
        desc: "Prompting, tool use, and reasoning edge-case exploration across language models.",
        tags: ["LLMs", "RAG"],
      },
      {
        title: "Agent Experiments",
        desc: "Autonomous multi-step loops and RAG workflows built inside the lab.",
        tags: ["Agents", "LangChain"],
      },
      {
        title: "Vision Chaos",
        desc: "Real-time perception, object detection, and edge Vision Transformer prototypes.",
        tags: ["PyTorch", "YOLO"],
      },
      {
        title: "Voice Lab",
        desc: "Speech recognition and conversational NLP pipelines using Whisper and Transformers.",
        tags: ["Whisper", "NLP"],
      },
      {
        title: "RL & Robotics Sandbox",
        desc: "Embodied control systems and decision-making agents bridging sensors and ROS.",
        tags: ["RL", "ROS"],
      },
      {
        title: "LLM Playground",
        desc: "Prompting, tool use, and reasoning edge-case exploration across language models.",
        tags: ["LLMs", "RAG"],
      },
      {
        title: "Agent Experiments",
        desc: "Autonomous multi-step loops and RAG workflows built inside the lab.",
        tags: ["Agents", "LangChain"],
      },
      {
        title: "Vision Chaos",
        desc: "Real-time perception, object detection, and edge Vision Transformer prototypes.",
        tags: ["PyTorch", "YOLO"],
      },
      {
        title: "Voice Lab",
        desc: "Speech recognition and conversational NLP pipelines using Whisper and Transformers.",
        tags: ["Whisper", "NLP"],
      },
      {
        title: "RL & Robotics Sandbox",
        desc: "Embodied control systems and decision-making agents bridging sensors and ROS.",
        tags: ["RL", "ROS"],
      },
    ],
    events: [
      { title: "Agentic AI", kind: "Workshop", date: "Dec 2025" },
      { title: "Epochon 2.0", kind: "Hackathon", date: "Feb 2025" },
    ],
    internships: [
      { company: "SurveySparrow", role: "AI Intern", person: "Madan Gopal" },
      { company: "Litmus7", role: "R&D Intern", person: "Lokesh Y" },
      { company: "Amazon", role: "SDE Intern", person: "Nitish Reddy" },
      { company: "Relanto", role: "ADSE", person: "Sanjit Teja" },
      { company: "Amazon", role: "SDE Intern", person: "Kaushik K" },
      { company: "Siemens", role: "SDE Intern", person: "Manvath M" },
      { company: "Relatio", role: "Product Manager Intern", person: "Madhuri K" },
      { company: "AppViewX", role: "Prompt Engineer", person: "Abhinav M" },
      { company: "Wekan", role: "Research Intern", person: "Vamsika" },
      { company: "Wekan", role: "Research Intern", person: "Joshitha" },
      { company: "Wekan", role: "Research Intern", person: "Punit" },
      { company: "Wekan", role: "Research Intern", person: "Vishwanath" },
      { company: "Wekan", role: "Research Intern", person: "Harshavardhan" },
      { company: "Heapvue", role: "ADSE-2", person: "Nishanth D" },
      { company: "CCMB-Lacones", role: "AI Intern", person: "Govardhan" },
      { company: "CCMB-Lacones", role: "LLM Ops Intern", person: "Amrutha" },
    ],
    papers: [
      {
        title: "Lightweight Vision Transformers for Edge Devices",
        venue: "ICVGIP 2025",
        year: "Dec 2025",
      },
      {
        title: "Attention Sparsity in Low-Resource NLP",
        venue: "ACL Student Workshop",
        year: "Jul 2025",
      },
      {
        title: "Lightweight Vision Transformers for Edge Devices",
        venue: "ICVGIP 2025",
        year: "Dec 2025",
      },
      {
        title: "Attention Sparsity in Low-Resource NLP",
        venue: "ACL Student Workshop",
        year: "Jul 2025",
      },
    ],
    competitionWins: [
      "Agentic AI Workshop (Dec 2025) & Epochon 2.0 Hackathon (Feb 2025)",
      "Publications at ICVGIP 2025 and ACL Student Workshop 2025",
      "16 alumni & member roles across Amazon, Siemens, Wekan, SurveySparrow, Litmus7 & CCMB-Lacones",
    ],
    members: [
      { name: "Punit Raveendran", tier: "Core", role: "AI Lead", photo: "/team/punit.webp" },
      { name: "Mohith Dande", tier: "Core", role: "AI Co-Lead", photo: "/team/ai-mohith.jpg" },
      { name: "Nishanth D", tier: "Core", role: "ACM Vice-Chair", photo: "/team/nishanth.webp" },
      { name: "Nandana", tier: "Member", photo: "/team/ai-nandana.jpg" },
      { name: "Nitish", tier: "Member", photo: "/team/ai-nitish.jpg" },
      { name: "Sanjana", tier: "Member", photo: "/team/ai-sanjana.jpg" },
      { name: "Sujith", tier: "Member", photo: "/team/ai-sujith.jpg" },
      { name: "Vaishnav", tier: "Member", photo: "/team/ai-vaishnav.jpg" },
      { name: "Gautam", tier: "Member", photo: "/team/ai-gautam.jpg" },
      { name: "Jayakanth", tier: "Member", photo: "/team/ai-jayakanth.jpg" },
      { name: "Joshith", tier: "Member", photo: "/team/ai-joshith.jpg" },
      { name: "Kawshik", tier: "Member", photo: "/team/ai-kawshik.jpg" },
      { name: "Vamsika", tier: "Member", photo: "/team/ai-vamsika.jpg" },
      { name: "Joshitha", tier: "Member", photo: "/team/ai-joshitha.jpg" },
      { name: "Koushik", tier: "Member", photo: "/team/ai-koushik.jpg" },
      { name: "Govardhan", tier: "Member", photo: "/team/ai-govardhan.jpg" },
      { name: "Mehrin", tier: "Member", photo: "/team/ai-mehrin.jpg" },
      { name: "Amrutha Tsavatapallo", tier: "Member", photo: "/team/ai-amrutha.jpg" },
      { name: "S. Jayachandrahasan", tier: "Member", photo: "/team/ai-jayachandrahasan.jpg" },
      { name: "Ragini Gupta", tier: "Member", photo: "/team/ai-ragini.jpg" },
      { name: "Anusree", tier: "Member", photo: "/team/ai-anusree.jpg" },
      { name: "Khyathi", tier: "Member", photo: "/team/ai-khyathi.jpg" },
    ],
    whyJoin: {
      eyebrow: "WHY JOIN AI",
      title: "From first models to research-grade systems",
      description: "Experiment, break things, and understand how AI works under the hood.",
      benefits: [
        {
          title: "Build Real AI Systems",
          desc: "Ship models as usable APIs, assistants, and intelligent tools — not just static notebooks.",
        },
        {
          title: "Work on What's Next",
          desc: "Dive into LLMs, agents, RL, and quantum AI — what is evolving right now.",
        },
        {
          title: "Learn by Breaking Things",
          desc: "Test limits, explore edge cases, and uncover why models fail.",
        },
        {
          title: "Research + Engineering Blend",
          desc: "Read papers, reproduce ideas, and turn theory into working systems.",
        },
        {
          title: "Strong Tech Network",
          desc: "Collaborate across ML, systems, and robotics with teams that execute complex ideas.",
        },
        {
          title: "Proof Over Claims",
          desc: "Leave with projects, experiments, and GitHub work that demonstrate what you can build.",
        },
        {
          title: "Build Real AI Systems",
          desc: "Ship models as usable APIs, assistants, and intelligent tools — not just static notebooks.",
        },
        {
          title: "Work on What's Next",
          desc: "Dive into LLMs, agents, RL, and quantum AI — what is evolving right now.",
        },
        {
          title: "Learn by Breaking Things",
          desc: "Test limits, explore edge cases, and uncover why models fail.",
        },
        {
          title: "Research + Engineering Blend",
          desc: "Read papers, reproduce ideas, and turn theory into working systems.",
        },
        {
          title: "Strong Tech Network",
          desc: "Collaborate across ML, systems, and robotics with teams that execute complex ideas.",
        },
        {
          title: "Proof Over Claims",
          desc: "Leave with projects, experiments, and GitHub work that demonstrate what you can build.",
        },
      ],
    },
    showcase: {
      wordmark: ["SIG AI", "AMRITAPURI"],
      navLabels: ["Psychic Lab", "Domains", "Crew & Proof"],
      landingKicker: "PSYCHIC MODEL LAB · AI / 01",
      landingTitle: ["Teach machines to", "notice the strange"],
      intro:
        "Explore machine learning from beginner-friendly notebooks to vision, NLP, autonomous agents, and deployable AI systems.",
      intro:
        "Explore machine learning from beginner-friendly notebooks to vision, NLP, autonomous agents, and deployable AI systems.",
      projectTitle: ["AI Research", "& Systems"],
      sphereLabel: ["Five core", "AI domains"],
      captureTitle: ["Model anomalies", "& publications"],
      magnifierLabel: ["Embodied unit", "200x zoom"],
      horizonTitle: ["Papers, events", "& placements"],
      passTitle: ["Autonomous", "crew & impact"],
      closeTitle: ["Enter the", "AI Lab"],
    },
  },
  {
    id: "sig-web",
    code: "DEV / 03",
    title: "Web & App",
    subtitle: "Web & App Dev, Blockchain",
    fullName: "Web & App Development, Blockchain",
    selectorTitle: "Web Lab",
    selectorHint: "Build what the screen believes",
    signal: "FRONTLINE INTERFACE UNIT",
    tagline: "Design the doorway. Code the world behind it — browser, pocket, or chain.",
    email: "acmchapter@am.amrita.edu",
    marquee: "WEB SIG — SHIP THE SIGNAL — RENDER THE REAL — CARRY THE FUTURE — ",
    words: ["components", "APIs", "interfaces", "mobile apps", "smart contracts"],
    image: "/sigs/sig-web-card.png",
    video: "/sigs/sig-web-card.png",
    desc: "Every app begins with an idea. Every website starts with a vision. We turn ideas into fast, impactful digital experiences.",
    details:
      "Design. Develop. Deploy. Spanning Full Stack Web, Mobile Apps, Blockchain smart contracts, and Cloud Engineering.",
    focus: [
      "Full Stack Development",
      "Blockchain Development",
      "App Development",
      "Cloud Engineering",
    ],
    details:
      "Design. Develop. Deploy. Spanning Full Stack Web, Mobile Apps, Blockchain smart contracts, and Cloud Engineering.",
    focus: [
      "Full Stack Development",
      "Blockchain Development",
      "App Development",
      "Cloud Engineering",
    ],
    wins: [
      "4 IEEE / ICCCNT / TQCEBT / SSRN research publications (Vignesh & Keerthana)",
      "7 shipped systems: Job Recommendation App, LMS, NFT Marketplace, SAPS & Logbook",
      "Internships at ISRO-VSSC, Infineon, Amrita Create & SkyMax",
    ],
    heroStory: {
      eyebrow: "ACM AMRITAPURI — FREQUENCY: LIVE",
      title: "Web & App Dev",
      lines: [
        "Every app begins with an idea. Every website starts with a vision.",
        "We turn those ideas into fast, beautiful, and impactful digital experiences that people love to use.",
      ],
      closing: "Design · Develop · Deploy",
    },
    briefing: {
      eyebrow: "THE DIGITAL FRONTIER",
      title: "Why Web & App",
      points: [
        "Global Canvas (5B+ reach on zero-install web)",
        "Mobile Edge (offline-first native & Flutter experiences)",
      ],
      points: [
        "Global Canvas (5B+ reach on zero-install web)",
        "Mobile Edge (offline-first native & Flutter experiences)",
      ],
      paragraphs: [
        "To build for the browser and the pocket is to design the gateways through which humanity interacts with the digital world.",
        "From decentralized ledgers that no single party controls to the cloud infrastructure that scales modern apps.",
      ],
    },
    domainsHeading: ["Engineering", "Tracks"],
    domainsDescription:
      "From responsive interfaces and mobile apps to Solidity smart contracts and cloud automation.",
    domainsDescription:
      "From responsive interfaces and mobile apps to Solidity smart contracts and cloud automation.",
    domains: [
      {
        title: "Full Stack Development",
        desc: "Design and build complete web applications from frontend interfaces to scalable backend services and databases.",
        tags: ["React", "Node.js", "PostgreSQL"],
      },
      {
        title: "Blockchain Development",
        desc: "Develop decentralized applications, smart contracts, and secure Web3 solutions for the next generation of the internet.",
        tags: ["Solidity", "Ethereum", "Web3.js"],
      },
      {
        title: "App Development",
        desc: "Build high-performance mobile applications with intuitive experiences for Android and iOS using modern frameworks.",
        tags: ["Flutter", "React Native", "Firebase"],
      },
      {
        title: "Cloud Engineering",
        desc: "Deploy, manage, and scale applications using cloud infrastructure, containers, automation, and modern DevOps practices.",
        tags: ["AWS", "Docker", "Kubernetes"],
      },
    ],
    projects: [
      {
        title: "Job Recommendation App",
        desc: "AI-driven career matching platform",
        tags: ["Flutter"],
      },
      {
        title: "Logbook Website",
        desc: "Activity logging & team tracking",
        tags: ["React", "Node.js"],
      },
      {
        title: "Sustainable App (EcoTrack)",
        desc: "Carbon footprint & eco tracking",
        tags: ["Flutter"],
      },
      {
        title: "Recruitment Website",
        desc: "Full-stack recruitment portal backed by PHP and PostgreSQL.",
        tags: ["React", "PHP", "PostgreSQL"],
      },
      {
        title: "Decentralized NFT Marketplace",
        desc: "Smart-contract asset marketplace built on blockchain.",
        tags: ["Blockchain", "Web3"],
      },
      {
        title: "Smart Automated Pumping System",
        desc: "Live web control dashboard for automated pumping infrastructure.",
        tags: ["React", "Node.js"],
      },
      {
        title: "Learning Management System",
        desc: "Full LMS platform built on React, Go, MongoDB, Firebase & Google Cloud.",
        tags: ["React", "Go", "MongoDB"],
      },
    ],
    events: [],
    internships: [
      { company: "Amrita Create", role: "Flutter Developer", person: "Johan Rajesh" },
      { company: "Amrita Create", role: "Flutter Developer", person: "Anantha Krishnan" },
      { company: "ISRO-VSSC", role: "Software Engineer Intern", person: "Jenica" },
      { company: "Infineon", role: "System Engineer Intern", person: "Aleena Sebastian" },
      { company: "SkyMax Value Tech", role: "Flutter Intern", person: "Anantha Krishnan" },
    ],
    papers: [
      {
        title:
          "Explainable Transformer-Based Attention Network for Temporal Relation Modeling and Context-Aware Fine-Grained Video Captioning",
        title:
          "Explainable Transformer-Based Attention Network for Temporal Relation Modeling and Context-Aware Fine-Grained Video Captioning",
        venue: "Accepted, TQCEBT’26",
        year: "2026",
        author: "Vignesh",
      },
      {
        title:
          "Facial Expression Recognition Using Multi-Modal Deep Learning with Graph Attention Networks",
        title:
          "Facial Expression Recognition Using Multi-Modal Deep Learning with Graph Attention Networks",
        venue: "Accepted, ICCCNT, IIT Indore",
        year: "2025",
        author: "Vignesh",
      },
      {
        title:
          "Developing a Sustainable Solution for the Increase in Agricultural Production: A Case from Sera Village, Uttarakhand",
        title:
          "Developing a Sustainable Solution for the Increase in Agricultural Production: A Case from Sera Village, Uttarakhand",
        venue: "Accepted, SSRN (ICSRF 2025)",
        year: "2025",
        author: "Keerthana",
      },
      {
        title:
          "Analytical Assessment of Urban Waste-to-Energy Conversion and Biomass Power Potential",
        title:
          "Analytical Assessment of Urban Waste-to-Energy Conversion and Biomass Power Potential",
        venue: "Accepted, IEEE ICEARS 2026",
        year: "2026",
        author: "Keerthana",
      },
    ],
    competitionWins: [
      "4 peer-reviewed acceptances (TQCEBT'26, IEEE ICEARS 2026, ICCCNT IIT Indore, ICSRF 2025)",
      "Software & Flutter internships at ISRO-VSSC, Infineon, Amrita Create & SkyMax",
      "7 deployed platforms across React, Flutter, Go, Blockchain & PostgreSQL",
    ],
    members: [
      { name: "Anirudh Suresh", tier: "Core", role: "Web & App Development Lead" },
      {
        name: "Gowri Menon",
        tier: "Core",
        role: "Web & App Co-Lead",
        photo: "/team/web-gowri-menon.jpg",
      },
      {
        name: "Sai Anand",
        tier: "Core",
        role: "Web Master",
        photo: "/team/sai-anand.jpg",
        photoPosition: "100% 80%",
        photoScale: 1.38,
        photoOrigin: "98% 56%",
      },
      { name: "Ashwani Nanda", tier: "Member", photo: "/team/web-ashwani-nanda.jpg" },
      { name: "Devu Manoj", tier: "Member", photo: "/team/web-devu-manoj.jpg" },
      { name: "Sriha Gara", tier: "Member", photo: "/team/web-sriha-gara.jpg" },
      { name: "Varshith", tier: "Member", photo: "/team/web-varshith.jpg" },
      { name: "Koushik Gopathi", tier: "Member", photo: "/team/web-koushik-gopathi.jpg" },
      { name: "Mival Maria", tier: "Member" },
      { name: "Muhammed Yazeen", tier: "Member" },
    ],
    whyJoin: {
      eyebrow: "WHY JOIN BLOCKCHAIN & CLOUD",
      title: "Ledger to infrastructure",
      description:
        "Learn how modern systems are trusted, deployed, and scaled — from smart contracts to multi-cloud architecture.",
      description:
        "Learn how modern systems are trusted, deployed, and scaled — from smart contracts to multi-cloud architecture.",
      benefits: [
        {
          title: "No Single Point of Control",
          desc: "Work with ledgers running across a global network of nodes instead of a single server.",
        },
        {
          title: "Records That Can't Be Rewritten",
          desc: "See how cryptographic hashing locks every block to detect tampering immediately.",
        },
        {
          title: "Smart Contracts, Not Just Theory",
          desc: "Write, test, and audit Solidity contracts on testnets before production.",
        },
        {
          title: "Rent Infrastructure, Don't Just Buy It",
          desc: "Provision storage, databases, and compute on AWS, Azure, and GCP.",
        },
        {
          title: "Public, Private & Hybrid Cloud",
          desc: "Work across shared infrastructure, single-org clouds, and hybrid deployments.",
        },
        {
          title: "A Portfolio That Proves It",
          desc: "Ship deployed apps, contracts, and cloud architectures recruiters can open directly.",
        },
        {
          title: "No Single Point of Control",
          desc: "Work with ledgers running across a global network of nodes instead of a single server.",
        },
        {
          title: "Records That Can't Be Rewritten",
          desc: "See how cryptographic hashing locks every block to detect tampering immediately.",
        },
        {
          title: "Smart Contracts, Not Just Theory",
          desc: "Write, test, and audit Solidity contracts on testnets before production.",
        },
        {
          title: "Rent Infrastructure, Don't Just Buy It",
          desc: "Provision storage, databases, and compute on AWS, Azure, and GCP.",
        },
        {
          title: "Public, Private & Hybrid Cloud",
          desc: "Work across shared infrastructure, single-org clouds, and hybrid deployments.",
        },
        {
          title: "A Portfolio That Proves It",
          desc: "Ship deployed apps, contracts, and cloud architectures recruiters can open directly.",
        },
      ],
    },
    showcase: {
      wordmark: ["WEB & APP", "DEVELOPMENT"],
      navLabels: ["Interface Unit", "Domains", "Builds & Crew"],
      landingKicker: "FRONTLINE INTERFACE UNIT · DEV / 03",
      landingTitle: ["Design the doorway.", "Code the world"],
      intro:
        "Every app begins with an idea. Every website starts with a vision. Design · Develop · Deploy across browser, mobile, chain & cloud.",
      intro:
        "Every app begins with an idea. Every website starts with a vision. Design · Develop · Deploy across browser, mobile, chain & cloud.",
      projectTitle: ["The Digital", "Frontier"],
      sphereLabel: ["Four core", "engineering tracks"],
      captureTitle: ["Shipped apps,", "sites & chains"],
      magnifierLabel: ["Interface node", "200x zoom"],
      horizonTitle: ["Projects, papers", "& internships"],
      passTitle: ["Web crew", "& ledger stack"],
      closeTitle: ["Ship with", "Web & App"],
    },
  },
  {
    id: "sig-cyber",
    code: "CYBER / 02",
    title: "SIG Cyber",
    subtitle: "Cyber Security",
    fullName: "Cyber Security",
    selectorTitle: "Cyber Security",
    selectorHint: "Firewall breach",
    signal: "FIREWALL BREACH UNIT",
    tagline: "Enter the lab, defend the signal.",
    email: "acmchapter@am.amrita.edu",
    marquee: "CYBER SECURITY SIG - BREACH DETECTED - ",
    words: ["CTFs", "forensics", "exploits", "defense", "red team"],
    image: "/sigs/sig-cyber-card.png",
    video: "/sigs/sig-cyber-card.png",
    desc: "Learn ethical hacking, digital forensics, web security, and the mindset needed to protect real systems.",
    details:
      "ACM Cyber turns curiosity into capability — building practical offensive and defensive skills for CTFs, research, and industry.",
    details:
      "ACM Cyber turns curiosity into capability — building practical offensive and defensive skills for CTFs, research, and industry.",
    focus: ["Web Security", "Cryptography", "Digital Forensics", "Reverse Engineering"],
    wins: [
      "TECHNOIR CTF National Runner-up & Kerala Police Dome CTF Runner-up",
      "IIT Madras Embedded CTF Top 10 · Buffer CTF Top 4 · Anokha CTF 4th place",
      "TryHackMe Top 8% team · Top 15% globally · Top 5 at TECHASHY IIT Kottayam",
    ],
    heroStory: {
      eyebrow: "ACM AMRITAPURI · CYBER SECURITY SIG",
      title: "You Scan A QR Code",
      lines: [
        "Nothing looks suspicious. And that's exactly the point.",
        "Most cyberattacks don't start with a complex hack; they start with a single moment of misplaced trust.",
      ],
      closing: "Welcome to cybersecurity.",
    },
    briefing: {
      eyebrow: "CASE FILE",
      title: "The Story Of The Tata Electronics Breach",
      points: [
        "1.4 TB alleged exfiltration",
        "Supply-chain critical infrastructure target",
        "Confidential iPhone 18 Pro & Tesla trade-secret drawings",
      ],
      points: [
        "1.4 TB alleged exfiltration",
        "Supply-chain critical infrastructure target",
        "Confidential iPhone 18 Pro & Tesla trade-secret drawings",
      ],
      paragraphs: [
        "Tata Electronics manufactures critical components behind the scenes — showing how ransomware and supply-chain breaches hit companies far outside consumer view.",
        "ACM Cyber exists to train students who can investigate, defend, and secure that critical infrastructure.",
      ],
      stats: [
        { value: "1.4 TB", label: "Internal data allegedly stolen" },
        { value: "iPhone 18 Pro", label: "Unreleased device details exposed" },
        { value: "Tesla", label: "Trade secret drawings leaked" },
      ],
    },
    domainsHeading: ["Our", "Mission"],
    domainsDescription:
      "Practical cybersecurity skills across web exploitation, cryptography, digital forensics, and binary reversing.",
    domainsDescription:
      "Practical cybersecurity skills across web exploitation, cryptography, digital forensics, and binary reversing.",
    domains: [
      {
        title: "Web Security",
        desc: "Hunt hidden weaknesses in web apps, from OWASP flaws to bug bounty methodology and penetration testing.",
        tags: ["OWASP", "Burp", "Auth"],
      },
      {
        title: "Cryptography",
        desc: "Master modern encryption, ciphers, hashing, signatures, and protocol security.",
        tags: ["Crypto", "Hashing", "RSA"],
      },
      {
        title: "Digital Forensics",
        desc: "Trace attackers, inspect packet captures, and recover evidence in incident response investigations.",
        tags: ["Wireshark", "Linux", "OSINT"],
      },
      {
        title: "Reversing & Pwn",
        desc: "Dissect binaries to uncover malware behavior, ransomware mechanics, and low-level vulnerabilities.",
        tags: ["pwn", "rev", "CTF"],
      },
    ],
    projects: [
      {
        title: "WebFuzzer",
        desc: "Custom coverage-guided web fuzzing engine for automated crash discovery and bug hunting.",
        tags: ["Fuzzing", "Python"],
      },
      {
        title: "CrumbJack",
        desc: "Session hijacking research tool extracting and converting browser cookies for security testing.",
        tags: ["Session Security", "Python"],
      },
      {
        title: "IDS DoS Firewall",
        desc: "Real-time intrusion detection script monitoring packet rates to flag and mitigate DoS traffic.",
        tags: ["IDS", "Networking"],
      },
      {
        title: "Epochon - GreenEra",
        desc: "Precision farming platform tackling crop disease diagnosis at scale.",
        tags: ["Hackathon", "ML"],
      },
      {
        title: "Fingerprint Deepfake Detection",
        desc: "Deep learning detector for silicone, 3D-printed, and AI-generated fingerprint spoofs.",
        tags: ["Deep Learning", "Biometrics"],
      },
      {
        title: "Ransomware Simulation",
        desc: "Safe, sandboxed simulation teaching encryption, key handling, and incident response.",
        tags: ["Malware Sim", "Security"],
      },
      {
        title: "WebFuzzer",
        desc: "Custom coverage-guided web fuzzing engine for automated crash discovery and bug hunting.",
        tags: ["Fuzzing", "Python"],
      },
      {
        title: "CrumbJack",
        desc: "Session hijacking research tool extracting and converting browser cookies for security testing.",
        tags: ["Session Security", "Python"],
      },
      {
        title: "IDS DoS Firewall",
        desc: "Real-time intrusion detection script monitoring packet rates to flag and mitigate DoS traffic.",
        tags: ["IDS", "Networking"],
      },
      {
        title: "Epochon - GreenEra",
        desc: "Precision farming platform tackling crop disease diagnosis at scale.",
        tags: ["Hackathon", "ML"],
      },
      {
        title: "Fingerprint Deepfake Detection",
        desc: "Deep learning detector for silicone, 3D-printed, and AI-generated fingerprint spoofs.",
        tags: ["Deep Learning", "Biometrics"],
      },
      {
        title: "Ransomware Simulation",
        desc: "Safe, sandboxed simulation teaching encryption, key handling, and incident response.",
        tags: ["Malware Sim", "Security"],
      },
    ],
    events: [
      {
        title: "Active Directory: Identity Management",
        kind: "Workshop",
        date: "Completed",
        summary:
          "Hands-on session covering security principals, GPO precedence, and Windows authentication.",
        summary:
          "Hands-on session covering security principals, GPO precedence, and Windows authentication.",
      },
      {
        title: "ISEA MeitY Initiative: Foundations of Cybersecurity",
        kind: "Workshop (CISAI × ACM)",
        date: "Completed",
        summary:
          "Joint workshop with CISAI under ISEA Phase-III, MeitY featuring live digital safety demos.",
        summary:
          "Joint workshop with CISAI under ISEA Phase-III, MeitY featuring live digital safety demos.",
      },
    ],
    internships: [
      { company: "xTREEM Multimedia", role: "Web Security Intern", person: "Vasudev" },
      { company: "Inlighn Tech", role: "Cyber Security Intern", person: "Semin" },
      { company: "Oasis Infobyte", role: "Cyber Security Intern", person: "Mohith" },
      { company: "Amroha Police Cyber Security", role: "Cyber Security Intern", person: "Anvesh" },
    ],
    papers: [
      {
        title: "A Chaos Game Representation Approach for Genome Analysis",
        venue: "International Conference",
        year: "2026",
        author: "Rushik",
      },
      {
        title: "Federated Learning-Based Secure Access Control in IoMT Systems",
        venue: "IEEE Publication",
        year: "2026",
        author: "Neha Manoj",
      },
      {
        title: "A Chaos Game Representation Approach for Genome Analysis",
        venue: "International Conference",
        year: "2026",
        author: "Rushik",
      },
      {
        title: "Federated Learning-Based Secure Access Control in IoMT Systems",
        venue: "IEEE Publication",
        year: "2026",
        author: "Neha Manoj",
      },
    ],
    achievementsPeople: [
      { name: "Akhil Menon", role: "Product Security Engineer", company: "Groww" },
      { name: "Neha Manoj", role: "Research Intern", company: "Ericsson" },
      { name: "Vasudev", role: "Security Researcher Intern", company: "Breachsimrange" },
      { name: "Aadithyan Raju", role: "Intern", company: "Bosch Global Software Technologies" },
      { name: "Vipin Venu", role: "Senior Security Researcher", company: "Innspark" },
    ],
    competitionWins: [
      "TECHNOIR CTF — National Runner-up",
      "IIT Madras Embedded CTF — Top 10 team in India",
      "Kerala Police Dome CTF — Runner-up",
      "Buffer CTF — Top 4 nationally · Anokha CTF — 4th place",
      "Top 15% globally in CTFs · TryHackMe Top 8% · Top 5 TECHASHY (IIT Kottayam)",
      "HackToLearn Best Girls Team (Jeevita) · Epochon 3rd Place (Nandana) · COCON '23 Adversary CTF (Akhil Menon)",
    ],
    hackathonNote:
      "Co-organized ISEA Phase III (MeitY) cybersecurity workshop with CISAI at Amrita Vishwa Vidyapeetham.",
    hackathonNote:
      "Co-organized ISEA Phase III (MeitY) cybersecurity workshop with CISAI at Amrita Vishwa Vidyapeetham.",
    members: [
      { name: "Semin", tier: "Core", role: "Cyber Lead" },
      { name: "Poonguzhali", tier: "Core", role: "Cyber Co-Lead" },
      { name: "Tenisha", tier: "Core", role: "Core Member", photo: "/team/cyber-tenisha.png" },
      { name: "Rajmohith", tier: "Core", role: "Core Member", photo: "/team/rajmohith.webp" },
      {
        name: "Rushik",
        tier: "Member",
        photo: "/team/cyber-rushik.png",
      },
      {
        name: "Nandana",
        tier: "Member",
        photo: "/team/cyber-nandana.png",
      },
      {
        name: "Jeevita",
        tier: "Member",
        photo: "/team/cyber-jeevita.png",
      },
      {
        name: "Aashiq",
        tier: "Member",
        photo: "/team/cyber-aashiq.png",
      },
      {
        name: "Adwaith",
        tier: "Member",
        photo: "/team/cyber-adwaith.png",
      },
      {
        name: "Karthika",
        tier: "Member",
        photo: "/team/cyber-karthika.png",
      },
      {
        name: "Navneeth",
        tier: "Member",
        photo: "/team/cyber-navneeth.png",
      },
      {
        name: "Shriya",
        tier: "Member",
        photo: "/team/cyber-shriya.png",
      },
      {
        name: "Nithilan",
        tier: "Member",
        photo: "/team/cyber-nithilan.png",
      },
      { name: "Anvesh", tier: "Member" },
      { name: "Arjun", tier: "Member" },
      { name: "Joseph", tier: "Member" },
      { name: "Abhinav", tier: "Member" },
    ],
    whyJoin: {
      eyebrow: "TRACK RECORD",
      title: "Curiosity turned into capability",
      description:
        "Hands-on workshops, custom security tooling, CTFs, publications, and industry security roles.",
      description:
        "Hands-on workshops, custom security tooling, CTFs, publications, and industry security roles.",
      benefits: [
        {
          title: "Real Security Tooling",
          desc: "Ship fuzzers, IDS firewalls, deepfake detectors, and sandboxed malware labs.",
        },
        {
          title: "National CTF Pedigree",
          desc: "Compete alongside teams ranked Top 4 nationally and Top 8% on TryHackMe.",
        },
        {
          title: "Hands-on Workshops",
          desc: "Deep dives into Active Directory, Web Exploitation, Forensics, and Reversing.",
        },
        {
          title: "Industry & Research Path",
          desc: "Members placed at Groww, Ericsson, Bosch, Innspark, and Breachsimrange.",
        },
        {
          title: "Real Security Tooling",
          desc: "Ship fuzzers, IDS firewalls, deepfake detectors, and sandboxed malware labs.",
        },
        {
          title: "National CTF Pedigree",
          desc: "Compete alongside teams ranked Top 4 nationally and Top 8% on TryHackMe.",
        },
        {
          title: "Hands-on Workshops",
          desc: "Deep dives into Active Directory, Web Exploitation, Forensics, and Reversing.",
        },
        {
          title: "Industry & Research Path",
          desc: "Members placed at Groww, Ericsson, Bosch, Innspark, and Breachsimrange.",
        },
      ],
    },
    showcase: {
      wordmark: ["SIG CYBER", "SECURITY"],
      navLabels: ["Breach Unit", "Mission", "Track Record"],
      landingKicker: "FIREWALL BREACH UNIT · CYBER / 02",
      landingTitle: ["You scan", "a QR code"],
      intro:
        "Nothing looks suspicious — and that's the point. Enter the lab to trace threats, reverse binaries, and defend real systems.",
      intro:
        "Nothing looks suspicious — and that's the point. Enter the lab to trace threats, reverse binaries, and defend real systems.",
      projectTitle: ["Case File:", "Tata Breach"],
      sphereLabel: ["Four security", "disciplines"],
      captureTitle: ["Project log", "& workshops"],
      magnifierLabel: ["Encrypted node", "200x zoom"],
      horizonTitle: ["CTFs, alumni", "& publications"],
      passTitle: ["Cyber unit", "& capabilities"],
      closeTitle: ["Defend with", "SIG Cyber"],
    },
  },
  {
    id: "sig-glitch",
    code: "GAME / 04",
    title: "Glitch",
    subtitle: "ACM Glitch · Game Dev",
    fullName: "ACM Glitch",
    selectorTitle: "Glitch Arena",
    selectorHint: "Build worlds, not just software",
    signal: "ACCEPT THE QUEST",
    tagline: "Turn curiosity into creation.",
    email: "acmchapter@am.amrita.edu",
    marquee: "GLITCH SIG - BUILD THE WORLD - ",
    words: ["engines", "shaders", "worlds", "npcs", "mechanics", "experiences"],
    image: "/sigs/sig-glitch-card.png",
    video: "/sigs/sig-glitch-card.png",
    desc: "Go from your first game engine project to shipping playable worlds — gameplay, AI, graphics, multiplayer, and optimization.",
    details:
      "The world doesn't remember software — it remembers experiences. ACM Glitch is where creators become game & simulation engineers.",
    focus: [
      "Gameplay Programming",
      "Game AI",
      "Level Design",
      "Graphics & Shaders",
      "Multiplayer Systems",
      "Optimization",
    ],
    details:
      "The world doesn't remember software — it remembers experiences. ACM Glitch is where creators become game & simulation engineers.",
    focus: [
      "Gameplay Programming",
      "Game AI",
      "Level Design",
      "Graphics & Shaders",
      "Multiplayer Systems",
      "Optimization",
    ],
    wins: [
      "Evolumin National Level Hackathon: Team Cobra (Bussa Surya) — Top 10 National Finalists",
      "5 playable builds: Death Strike, Asteroid Blast, Gravity Flip, Shadow Memory, Brick Breaker",
    ],
    heroStory: {
      eyebrow: "ACM GLITCH - GAME DEV SIG",
      title: "This Is ACM Glitch",
      lines: [
        "The world doesn't remember software. It remembers experiences.",
        "Every unforgettable world and boss fight started with someone deciding to build it.",
      ],
      closing: "Turn curiosity into creation.",
    },
    briefing: {
      eyebrow: "THE BRIEFING",
      title: "Why Game Development?",
      points: [
        "AI · Computer Graphics · Physics & Math",
        "Networking · UI/UX & Animation · Audio Engineering",
        "Powers VR, AR, digital twins, medical & robotics simulation",
      ],
      paragraphs: [
        "Game development brings almost every area of computer science together into a single real-time build.",
        "Our mission: turn curiosity into creation — one prototype, one bug, one shipped project at a time.",
      ],
    },
    domainsHeading: ["Choose your", "skill tree"],
    domainsDescription:
      "Every skill tree starts beginner-friendly and levels up into real studio production complexity.",
    domainsDescription:
      "Every skill tree starts beginner-friendly and levels up into real studio production complexity.",
    domains: [
      {
        title: "Gameplay Programming",
        desc: "Build mechanics, combat systems, inventories, movement, and core loop logic.",
        tags: ["C#", "C++", "Unity"],
      },
      {
        title: "Game AI",
        desc: "Create intelligent NPCs using pathfinding, behavior trees, state machines, and procedural logic.",
        tags: ["Behavior Trees", "Pathfinding", "FSMs"],
      },
      {
        title: "Level Design",
        desc: "Design immersive worlds, puzzles, progression systems, and memorable player flow.",
        tags: ["World Building", "Puzzles"],
      },
      {
        title: "Graphics & Shaders",
        desc: "Explore lighting, rendering pipelines, VFX, post-processing, and custom shaders.",
        tags: ["Shaders", "VFX", "Rendering"],
      },
      {
        title: "Multiplayer Systems",
        desc: "Build online games with state sync, matchmaking, and low-latency networking.",
        tags: ["Networking", "Sync", "Matchmaking"],
      },
      {
        title: "Optimization",
        desc: "Profile frame times, memory budgets, streaming systems, and scalable engine architecture.",
        tags: ["Profiling", "Perf"],
      },
      {
        title: "Gameplay Programming",
        desc: "Build mechanics, combat systems, inventories, movement, and core loop logic.",
        tags: ["C#", "C++", "Unity"],
      },
      {
        title: "Game AI",
        desc: "Create intelligent NPCs using pathfinding, behavior trees, state machines, and procedural logic.",
        tags: ["Behavior Trees", "Pathfinding", "FSMs"],
      },
      {
        title: "Level Design",
        desc: "Design immersive worlds, puzzles, progression systems, and memorable player flow.",
        tags: ["World Building", "Puzzles"],
      },
      {
        title: "Graphics & Shaders",
        desc: "Explore lighting, rendering pipelines, VFX, post-processing, and custom shaders.",
        tags: ["Shaders", "VFX", "Rendering"],
      },
      {
        title: "Multiplayer Systems",
        desc: "Build online games with state sync, matchmaking, and low-latency networking.",
        tags: ["Networking", "Sync", "Matchmaking"],
      },
      {
        title: "Optimization",
        desc: "Profile frame times, memory budgets, streaming systems, and scalable engine architecture.",
        tags: ["Profiling", "Perf"],
      },
    ],
    projects: [
      {
        title: "Brick Breaker",
        desc: "Arcade classic reimagined with glowing neon aesthetics, custom collision physics, and scaling levels.",
        tags: ["Arcade", "Unity", "C#"],
      },
      {
        title: "Gravity Flip",
        desc: "Reflex platformer driven by real-time physics vector manipulation and gravity inversion.",
        tags: ["2D Platformer", "Mechanics", "Unity"],
      },
      {
        title: "Shadow Memory",
        desc: "Tactical grid puzzle focused on procedural memory validation and movement array tracking.",
        tags: ["Puzzle", "Grid-Based", "C#"],
      },
      {
        title: "Asteroid Blast",
        desc: "Space shooter handling momentum shifts, object transforms, and projectile hit detection.",
        tags: ["Space Shooter", "Arcade", "2D"],
      },
      {
        title: "Death Strike",
        desc: "3D third-person fantasy RPG sandbox showcasing atmospheric lighting and character mechanics.",
        tags: ["3D RPG", "Unreal Engine", "Graphics"],
      },
      {
        title: "Brick Breaker",
        desc: "Arcade classic reimagined with glowing neon aesthetics, custom collision physics, and scaling levels.",
        tags: ["Arcade", "Unity", "C#"],
      },
      {
        title: "Gravity Flip",
        desc: "Reflex platformer driven by real-time physics vector manipulation and gravity inversion.",
        tags: ["2D Platformer", "Mechanics", "Unity"],
      },
      {
        title: "Shadow Memory",
        desc: "Tactical grid puzzle focused on procedural memory validation and movement array tracking.",
        tags: ["Puzzle", "Grid-Based", "C#"],
      },
      {
        title: "Asteroid Blast",
        desc: "Space shooter handling momentum shifts, object transforms, and projectile hit detection.",
        tags: ["Space Shooter", "Arcade", "2D"],
      },
      {
        title: "Death Strike",
        desc: "3D third-person fantasy RPG sandbox showcasing atmospheric lighting and character mechanics.",
        tags: ["3D RPG", "Unreal Engine", "Graphics"],
      },
    ],
    events: [
      {
        title: "Evolumin National Level Hackathon",
        kind: "Top 10 National Finalists",
        date: "Team Cobra (Bussa Surya)",
        summary:
          "Advanced through national stages to finish among the Top 10 teams nationwide at Evolumin.",
        summary:
          "Advanced through national stages to finish among the Top 10 teams nationwide at Evolumin.",
      },
    ],
    internships: [],
    papers: [],
    competitionWins: [
      "Evolumin National Level Hackathon — Top 10 National Finalists (Team Cobra · Bussa Surya)",
      "Shipped 2D, physics platformer, tactical puzzle, space shooter & 3D Unreal Engine builds",
    ],
    members: [
      {
        name: "Parth",
        tier: "Core",
        role: "Glitch Lead",
        specialty: "Lead",
        photo: "/team/parth-glitch-lead.jpg",
      },
      {
        name: "Marella Jaswanth",
        tier: "Member",
        role: "Glitch Member",
        specialty: "Member",
        photo: "/team/marella-jaswanth.jpg",
        photoPosition: "50% 82%",
      },
      {
        name: "Alandev JS",
        tier: "Member",
        role: "Glitch Member",
        specialty: "Member",
        photo: "/team/alandev-js.jpg",
      },
      {
        name: "Meera Krishna S",
        tier: "Member",
        role: "Glitch Member",
        specialty: "Member",
        photo: "/team/meera-krishna-s.jpg",
      },
    ],
    whyJoin: {
      eyebrow: "WHY JOIN GLITCH",
      title: "From Player To Creator",
      description: "Anyone can play. Creators design the worlds.",
      benefits: [
        {
          title: "Build Real Games, Not Just Demos",
          desc: "Ship 2D, 3D, multiplayer, and mobile builds instead of toy assignments.",
        },
        {
          title: "Every CS Discipline, One Build",
          desc: "Combine AI, graphics, physics, networking, and optimization in one project.",
        },
        {
          title: "Beyond Games: VR, AR & Simulation",
          desc: "Master engines powering medical sims, digital twins, film, and robotics.",
        },
        {
          title: "Learn By Shipping",
          desc: "Jams, sprints, and prototypes where every bug levels up your engineering.",
        },
        {
          title: "Tools Real Studios Use",
          desc: "Build in Unity, Unreal Engine, Godot, C#, C++, Blender, and Aseprite.",
        },
        {
          title: "Portfolio Of Playable Work",
          desc: "Leave with shipped games and jam entries people can actually open and play.",
        },
        {
          title: "Build Real Games, Not Just Demos",
          desc: "Ship 2D, 3D, multiplayer, and mobile builds instead of toy assignments.",
        },
        {
          title: "Every CS Discipline, One Build",
          desc: "Combine AI, graphics, physics, networking, and optimization in one project.",
        },
        {
          title: "Beyond Games: VR, AR & Simulation",
          desc: "Master engines powering medical sims, digital twins, film, and robotics.",
        },
        {
          title: "Learn By Shipping",
          desc: "Jams, sprints, and prototypes where every bug levels up your engineering.",
        },
        {
          title: "Tools Real Studios Use",
          desc: "Build in Unity, Unreal Engine, Godot, C#, C++, Blender, and Aseprite.",
        },
        {
          title: "Portfolio Of Playable Work",
          desc: "Leave with shipped games and jam entries people can actually open and play.",
        },
      ],
    },
    arsenal: [
      "Unity",
      "Unreal Engine",
      "Godot",
      "C#",
      "C++",
      "Blender",
      "Git & GitHub",
      "Aseprite",
    ],
    endgame: [
      "Game Development",
      "Graphics Engineering",
      "AR/VR",
      "Simulation Engineering",
      "Software Engineering",
      "Open Source",
    ],
    arsenal: [
      "Unity",
      "Unreal Engine",
      "Godot",
      "C#",
      "C++",
      "Blender",
      "Git & GitHub",
      "Aseprite",
    ],
    endgame: [
      "Game Development",
      "Graphics Engineering",
      "AR/VR",
      "Simulation Engineering",
      "Software Engineering",
      "Open Source",
    ],
    showcase: {
      wordmark: ["GLITCH", "GAME DEV"],
      navLabels: ["Accept Quest", "Skill Tree", "Builds & Party"],
      landingKicker: "ACM GLITCH · GAME / 04",
      landingTitle: ["Anyone can play.", "Creators build"],
      intro:
        "The world doesn't remember software — it remembers experiences. Build worlds with AI, shaders, physics, and multiplayer engines.",
      intro:
        "The world doesn't remember software — it remembers experiences. Build worlds with AI, shaders, physics, and multiplayer engines.",
      projectTitle: ["Why Game", "Development?"],
      sphereLabel: ["Choose your", "skill tree"],
      captureTitle: ["Playable builds", "& Evolumin Top 10"],
      magnifierLabel: ["Shader pipeline", "200x zoom"],
      horizonTitle: ["Arcade builds", "& Arsenal"],
      passTitle: ["The Party", "& Philosophy"],
      closeTitle: ["Accept the", "Quest"],
    },
  },
];

const SIG_GROUP_ORDER: Record<SigKey, number> = {
  "sig-ai": 0,
  "sig-web": 1,
  "sig-cyber": 2,
  "sig-glitch": 3,
};

export const SIG_GROUPS = [...SIG_GROUPS_IN_SOURCE_ORDER].sort(
  (a, b) => SIG_GROUP_ORDER[a.id] - SIG_GROUP_ORDER[b.id],
);
