import { Link } from "react-router-dom";
import { Github, Linkedin, Twitter } from "lucide-react";
import Logo from "../ui/Logo";

// Footer links only point at pages/sections that exist in the app.
const FooterLink = ({ href, to, children }) => {
  const className = "text-slate-400 hover:text-white transition-colors duration-200";
  return to ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );
};

const SocialLink = ({ href, label, children }) => (
  <a
    href={href}
    aria-label={label}
    className="w-10 h-10 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center hover:bg-brand-700 transition-colors duration-300"
    target="_blank"
    rel="noopener noreferrer"
  >
    {children}
  </a>
);

const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 pt-14 sm:pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="col-span-2">
          <Logo light className="mb-4" />
          <p className="text-slate-400 max-w-sm">
            The simplest way to create, track and send professional invoices — with
            AI doing the busy work.
          </p>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-4">Product</h3>
          <ul className="space-y-2">
            <li><FooterLink href="#features">Features</FooterLink></li>
            <li><FooterLink href="#testimonials">Testimonials</FooterLink></li>
            <li><FooterLink href="#faq">FAQ</FooterLink></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-4">Account</h3>
          <ul className="space-y-2">
            <li><FooterLink to="/login">Login</FooterLink></li>
            <li><FooterLink to="/signup">Sign Up</FooterLink></li>
            <li><FooterLink to="/dashboard">Dashboard</FooterLink></li>
          </ul>
        </div>
      </div>

      <div className="mt-12 border-t border-white/10 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-sm text-center">
            &copy; {new Date().getFullYear()} AI Invoice Generator. All rights reserved.
          </p>
          <div className="flex gap-3">
            <SocialLink href="https://twitter.com" label="Twitter">
              <Twitter className="w-5 h-5 text-white" />
            </SocialLink>
            <SocialLink href="https://github.com" label="GitHub">
              <Github className="w-5 h-5 text-white" />
            </SocialLink>
            <SocialLink href="https://linkedin.com" label="LinkedIn">
              <Linkedin className="w-5 h-5 text-white" />
            </SocialLink>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
