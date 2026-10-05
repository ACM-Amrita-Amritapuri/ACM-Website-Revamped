import { motion } from "framer-motion";
import PersonCard from "../../components/PersonCard";

const faculty = [
  {
    prefix: "Dr.",
    name: "Geetha M",
    role: "Faculty Sponsor",
    area: "Chapter Sponsor",
    image: "/Geethamam.jpg",
  },
  {
    prefix: "Dr.",
    name: "Swaminathan J",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/Swaminathanj.jpg",
  },
  {
    prefix: "Mr.",
    name: "P. K. Binu",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/Binupk.jpg",
  },
  {
    prefix: "Dr.",
    name: "Gopakumar G",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/Gopakumarg.jpg",
  },
  {
    prefix: "Dr.",
    name: "Lekshmi S. Nair",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/Lakshmi_mam.jpg",
  },
  {
    prefix: "",
    name: "Shalu Murali",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/shalu_sir.jpeg",
  },
  {
    prefix: "",
    name: "Priya M",
    role: "Executive Committee Member",
    area: "Faculty Committee",
    image: "/Priyamam1.png",
  },
];

export default function Faculty() {
  return (
    <div className="subpage people-clean-page faculty-clean-page">
      <section className="people-hero section-shell">
        <h1>
          <motion.span
            initial={{ opacity: 0, y: 70 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.15,
              ease: "easeOut",
            }}
          >
            EXPERIENCE
          </motion.span>

          <motion.span
            initial={{ opacity: 0, y: 70 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.35,
              ease: "easeOut",
            }}
          >
            BEHIND
          </motion.span>

          <motion.span
            className="outlined"
            initial={{ opacity: 0, y: 70 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.55,
              ease: "easeOut",
            }}
          >
            THE EXPERIMENT.
          </motion.span>
        </h1>
      </section>

      <motion.section
        className="section-shell profile-grid"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        aria-label="Faculty mentors"
      >
        {faculty.map((person, index) => <PersonCard person={person} index={index} className="profile-card" key={person.name} />)}
      </motion.section>

    </div>
  );
}