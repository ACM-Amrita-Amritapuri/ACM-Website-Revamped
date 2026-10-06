import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import SiteSearch from "./SiteSearch";

const links=[{label:"About",href:"/about"},{label:"SIGs",href:"/sigs"},{label:"Events",href:"/events"},{label:"Achievements",href:"/achievements"},{label:"Core",href:"/core"},{label:"Alumni",href:"/alumni"},{label:"Faculty",href:"/faculty"},{label:"Contact",href:"/contact"}];

export default function Header() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  
  return (
    <header className="site-header">
      <div className="section-shell header-inner">
        <Link href="/" className="brand" aria-label="ACM Amritapuri home">
          <Image src="/Logo.png" alt="ACM Logo" width={174} height={38} priority/>
        </Link>
        <button className="menu-button" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label="Toggle navigation" aria-controls="main-navigation">
          <span/>
          <span/>
        </button>
        <nav id="main-navigation" className={open?"open":""} aria-label="Main navigation">
          {links.map(link=>
            <Link 
              className={router.pathname===link.href?"active":""}
              aria-current={router.pathname===link.href?"page":undefined}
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
        <SiteSearch />
      </div>
    </header>
  );
}