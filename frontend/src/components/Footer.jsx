import { Link } from "react-router-dom";
import "./Footer.css";

const footerGroups = [
  {
    title: "Platform",
    links: [
      { label: "Find jobs", to: "/jobs" },
      { label: "For developers", to: "/register/candidate" },
      { label: "For employers", to: "/register/employer" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", to: "/legal/terms" },
      { label: "Privacy Policy", to: "/legal/privacy" },
      { label: "Cookie Policy", to: "/legal/cookies" },
    ],
  },
  {
    title: "Trust & Safety",
    links: [
      { label: "Legal & Trust Center", to: "/legal" },
      { label: "LGPD & Data Rights", to: "/legal/data-protection" },
      { label: "Community Guidelines", to: "/legal/community" },
      { label: "Recruitment Policy", to: "/legal/recruitment" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="devhire-footer">
      <div className="devhire-footer-container">
        <div className="devhire-footer-grid">
          <div className="devhire-footer-brand">
            <Link to="/" className="brand" aria-label="DevHire home">
              <span className="brand-icon">&lt;/&gt;</span>
              <span>
                dev<span className="brand-accent">hire</span>
              </span>
            </Link>

            <p>
              Connecting talented developers with ambitious companies
              building the future.
            </p>

            <span className="devhire-footer-domain">
              devhire.pro
            </span>
          </div>

          {footerGroups.map((group) => (
            <nav
              className="devhire-footer-group"
              aria-label={group.title}
              key={group.title}
            >
              <h2>{group.title}</h2>

              {group.links.map((link) => (
                <Link key={link.to} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        <div className="devhire-footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} DevHire.
            All rights reserved.
          </p>

          <div className="devhire-footer-values">
            <span>Privacy</span>
            <span>Security</span>
            <span>Responsible recruitment</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
