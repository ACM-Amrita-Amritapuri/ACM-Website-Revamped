import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";

const links = [
  { label: "About", href: "/about" },
  { label: "SIGs", href: "/sigs" },
  { label: "Events", href: "/events" },
  { label: "Achievements", href: "/achievements" },
  { label: "Core", href: "/core" },
  { label: "Alumni", href: "/alumni" },
  { label: "Faculty", href: "/faculty" },
  { label: "Contact", href: "/contact" }
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  
  return (
    <header className="site-header">
      
      {/* 
        ELEGANT NAVY/TEAL THEME HEADER STYLES
      */}
      <style dangerouslySetInnerHTML={{__html: `
        .site-header {
          background: rgba(47, 65, 86, 0.95) !important; /* Navy Background */
          backdrop-filter: blur(12px) !important; 
          -webkit-backdrop-filter: blur(12px) !important;
          border-bottom: 1px solid #567C8D !important; /* Teal Border */
          padding-top: 15px !important;
          padding-bottom: 15px !important;
        }

        /* Forces logo to pure white to contrast with Navy */
        .brand img {
          filter: brightness(0) invert(1) !important;
        }

        .site-header nav {
          display: flex !important;
          align-items: center !important;
          gap: 1.2rem !important;
        }

        .site-header nav a {
          font-size: 1rem !important;
          font-weight: 600 !important;
          padding: 8px 16px !important;
          border-radius: 6px !important;
          transition: all 0.2s ease-in-out !important;
          color: #C8D9E6 !important; /* Sky Blue Text */
          text-decoration: none !important;
        }

        /* Hover Effect - Teal Box with Beige Text */
        .site-header nav a:hover {
          color: #F5EFE6 !important; /* Beige Text */
          background-color: #567C8D !important; /* Teal Background */
        }

        /* Active State - Sky Blue Box with Navy Text */
        .site-header nav a.active {
          color: #2F4156 !important; /* Navy Text */
          background-color: #C8D9E6 !important; /* Sky Blue Background */
        }
        
        .site-header nav a.active::after {
          display: none !important; 
        }

        /* Mobile menu button lines -> Sky Blue */
        .menu-button span {
          background-color: #C8D9E6 !important;
        }
      `}} />

      <div className="section-shell header-inner">
        <Link href="/" className="brand" aria-label="ACM Amritapuri home">
          <Image src="/Logo.png" alt="ACM Logo" width={174} height={38} priority/>
        </Link>
        <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle navigation">
          <span/>
          <span/>
        </button>
        <nav className={open ? "open" : ""} aria-label="Main navigation">
          {links.map(link =>
            <Link 
              className={router.pathname === link.href ? "active" : ""} 
              href={link.href} 
              key={link.label} 
              onClick={event => {
                if(router.pathname === link.href) event.preventDefault();
                setOpen(false)
              }}
            >
              {link.label}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}