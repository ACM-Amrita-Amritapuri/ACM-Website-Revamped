import Image from "next/image";
import Link from "next/link";
import { FiGithub, FiLinkedin, FiInstagram } from "react-icons/fi";

export default function PersonCard({ person, index = 0, className = "alumni-card" }) {
  const socials = [
    [person.linkedin, FiLinkedin, "LinkedIn"],
    [person.github, FiGithub, "GitHub"],
    [person.instagram, FiInstagram, "Instagram"],
  ].filter(([href]) => href);
  return <article className={`person-card ${className}`}>
    <div className="person-image"><Image src={person.image} alt={person.name} fill sizes="(max-width: 600px) 90vw, 280px" priority={index < 4} /></div>
    <div className="person-info"><small>{person.role}</small><h3>{person.name}</h3>{person.area && <p>{person.area}</p>}{socials.length > 0 && <div className="person-socials">{socials.map(([href,Icon,label])=><Link href={href} target="_blank" rel="noreferrer" aria-label={`${person.name} on ${label}`} key={label}><Icon/></Link>)}</div>}</div>
  </article>;
}
