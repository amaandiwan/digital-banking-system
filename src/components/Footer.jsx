import React from "react";
import "./Footer.css";

const footerLinks = [
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Security Tips", href: "/security-tips" }
];

const Footer = () => (
  <footer className="dfcl-footer">
    <div className="dfcl-footer-container">
      <div className="dfcl-footer-logo-wrap">
        <div className="dfcl-footer-logo">DFCL</div>
      </div>
      <span className="dfcl-footer-label">
        © DFCL Bank (Diwan Finance Corporation Ltd). All Rights Reserved
        <span className="dfcl-footer-support">
          Support Contact: <a href="mailto:bitsstudent15127@gmail.com">dfclsupport@gmail.com</a>
        </span>
      </span>
      <div className="dfcl-footer-links">
        {footerLinks.map((link, i) => (
          <React.Fragment key={link.label}>
            <a href={link.href}>{link.label}</a>
            {i < footerLinks.length - 1 && <span className="dfcl-footer-separator">|</span>}
          </React.Fragment>
        ))}
      </div>
    </div>
  </footer>
);

export default Footer;
