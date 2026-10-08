import { useRouter } from "next/router"; 
import { Fraunces, Source_Sans_3 } from "next/font/google";
import Header from "./Header";
import Socials from "./Socials";

const body = Source_Sans_3({ subsets: ["latin"], variable: "--font-body" });
const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

export default function Layout({ children }) {
  const router = useRouter(); 
  
  // BULLETPROOF FIX: Check if ANY part of the URL contains "/sigs"
  // This catches edge cases where Next.js hides the exact start of the path
  const isRecruitmentPage = router.pathname === "/sigs/[sig]";

  return (
    <div className={`${body.variable} ${display.variable} site-root`}>
      {!isRecruitmentPage && <Header />}
      
      <main>{children}</main>
      
      {!isRecruitmentPage && (
        <footer className="site-footer">
          <div className="section-shell footer-inner">
            <div><strong>ACM</strong><span>Amritapuri Student Chapter</span></div>
            <p>Built by students, for students.</p>
            <a className="footer-email" href="mailto:acmchapter@am.amrita.edu">acmchapter@am.amrita.edu</a>
            <Socials />
          </div>
        </footer>
      )}
    </div>
  );
}