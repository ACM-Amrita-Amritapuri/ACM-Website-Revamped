import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FiSearch, FiX } from "react-icons/fi";

const searchItems = [
  { title: "Home", description: "ACM Amritapuri student chapter", href: "/" },
  { title: "Student Interest Groups", description: "AI, Cybersecurity, Web & App, and Glitch", href: "/sigs" },
  { title: "Artificial Intelligence", description: "AI SIG projects, domains, and members", href: "/sigs/ai" },
  { title: "Cybersecurity", description: "Cyber SIG projects, workshops, and members", href: "/sigs/cyber" },
  { title: "Web & App", description: "Web and app development SIG", href: "/sigs/web" },
  { title: "Glitch", description: "Game development SIG", href: "/sigs/glitch" },
  { title: "Events", description: "Hackathons, outreach programs, and workshops", href: "/events" },
  { title: "Achievements", description: "Chapter competition and project highlights", href: "/achievements" },
  { title: "Core Committee", description: "Meet the student leaders", href: "/core" },
  { title: "Faculty", description: "Faculty mentors and advisors", href: "/faculty" },
  { title: "Alumni", description: "Past chapter leaders and alumni destinations", href: "/alumni" },
  { title: "Projects", description: "Selected chapter projects", href: "/projects" },
  { title: "Bridge Course", description: "First-year foundation program", href: "/bridge_course" },
];

export default function SiteSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalizedQuery) return [];
    return searchItems.filter((item) =>
      `${item.title} ${item.description}`.toLowerCase().includes(normalizedQuery)
    ).slice(0, 6);
  }, [normalizedQuery]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  const closeSearch = () => {
    setIsOpen(false);
    setQuery("");
  };

  return (
    <div className="site-search">
      <button
        type="button"
        className="site-search-toggle"
        aria-label={isOpen ? "Close search" : "Search the site"}
        aria-expanded={isOpen}
        aria-controls="site-search-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <FiX aria-hidden="true" /> : <FiSearch aria-hidden="true" />}
      </button>
      {isOpen && (
        <div className="site-search-panel" id="site-search-panel">
          <label htmlFor="site-search-input">Search ACM Amritapuri</label>
          <input
            id="site-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try events, AI, projects..."
            autoFocus
          />
          <div className="site-search-results" aria-live="polite">
            {!normalizedQuery && <p>Enter a topic to find a page.</p>}
            {normalizedQuery && results.length === 0 && <p>No matching pages found.</p>}
            {results.map((result) => (
              <Link href={result.href} key={result.href} onClick={closeSearch}>
                <strong>{result.title}</strong>
                <span>{result.description}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
