import { FiBookOpen, FiCpu, FiGlobe, FiUsers } from "react-icons/fi";

export const chapterEvents = [
  {
    id: "01",
    year: "2024",
    title: "EvoLUMIN",
    type: "National Tech Hackathon",
    date: "26-27 October 2024",
    format: "36-hour grand finale",
    audience: "Students across India",
    description:
      "A national innovation challenge built around meaningful real-world problems. More than 250 teams registered, 65 ideas were submitted, and 25 finalist teams came together at Amritapuri for an intense offline build.",
    tags: ["Healthcare", "Agriculture", "Sustainable Development"],
    href: "https://evo-lumin.vercel.app/",
    Icon: FiCpu,
  },
  {
    id: "02",
    year: "2025",
    title: "ACM Summer School",
    type: "Technology Outreach Program",
    date: "Summer 2025",
    format: "Immersive hands-on program",
    audience: "Young technology learners",
    description:
      "A beginner-friendly technology adventure designed around learning by doing, connecting with experts, and building alongside other curious students.",
    tags: ["AI & ML", "Cybersecurity", "Web & App", "Game Development", "Robotics & Aerospace"],
    href: "https://aseam.acm.org/summerschool/",
    Icon: FiGlobe,
  },
  {
    id: "03",
    year: "2025",
    title: "OLabs Hackathon",
    type: "National Education Hackathon",
    date: "28 February-1 March 2025",
    format: "36-hour offline finale",
    audience: "Students & industry professionals",
    description:
      "A national hackathon focused on reimagining virtual education through creative, practical, and scalable technology for the OLabs learning platform.",
    tags: ["AI", "Cybersecurity", "VR / AR", "Data Science", "IoT", "LLMs"],
    href: "https://www.amrita.edu/events/olabs-hackathon/",
    Icon: FiUsers,
  },
  {
    id: "04",
    year: "2024",
    title: "Bridge Course",
    type: "First-Year Foundation Program",
    date: "Two-month program",
    format: "Theory + practical sessions",
    audience: "First-year engineering students",
    description:
      "A guided transition from school to college that helps new students explore technical fields, build foundational skills, and discover the direction they want to pursue.",
    tags: ["Artificial Intelligence", "Cybersecurity", "Competitive Programming", "Web Development"],
    href: "/bridge_course",
    Icon: FiBookOpen,
  },
];
