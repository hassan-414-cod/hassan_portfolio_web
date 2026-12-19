'use client';

import { useState } from 'react';
import { webDeveloperProfile } from '../data/web-projects';

// Contact block, email popup and footer. Ported from the old Web page.
export default function ContactSection() {
  const [showEmailBox, setShowEmailBox] = useState(false);
  const [copied, setCopied] = useState(false);
  const { email, linkedin, expertise } = webDeveloperProfile;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <section id="contact" className="contact">
        <h2 className="section-title">Get In Touch</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem' }}>
          Interested in working together? Let&apos;s connect!
        </p>
        <div className="contact-links">
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); setShowEmailBox(true); }}
            className="contact-icon"
            title="Email"
          >
            <i className="fas fa-envelope"></i>
          </a>
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="contact-icon linkedin"
            title="LinkedIn"
          >
            <i className="fab fa-linkedin"></i>
          </a>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-content">
          <div className="footer-expertise">
            <h3>My Expertise:</h3>
            <ul className="expertise-list">
              {expertise.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="footer-copyright">&copy; {new Date().getFullYear()} Hassan Mahmud.</p>
      </footer>

      {/* Email popup */}
      <div className={`modal-overlay ${showEmailBox ? 'active' : ''}`} onClick={() => setShowEmailBox(false)}>
        <div
          className="modal-content"
          style={{ maxWidth: '400px', textAlign: 'center', padding: '2.5rem 2rem' }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="modal-close" onClick={() => setShowEmailBox(false)}>
            <i className="fas fa-times"></i>
          </button>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', color: 'var(--text-main)' }}>Contact Email</h3>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--glass-bg)',
              padding: '1rem',
              border: '1px solid var(--glass-border)',
              gap: '10px',
            }}
          >
            <span style={{ color: 'var(--text-muted)', fontSize: '0.95rem', wordBreak: 'break-all', textAlign: 'left' }}>
              {email}
            </span>
            <button
              onClick={handleCopyEmail}
              style={{
                background: 'none',
                border: 'none',
                color: copied ? '#10b981' : 'var(--accent-primary)',
                cursor: 'pointer',
                fontSize: '1.2rem',
                transition: 'all 0.3s',
                padding: '0.5rem',
                flexShrink: 0,
              }}
              title="Copy to clipboard"
            >
              <i className={copied ? 'fas fa-check' : 'fas fa-copy'}></i>
            </button>
          </div>
          {copied && (
            <p style={{ color: '#10b981', marginTop: '1rem', fontSize: '0.9rem' }}>Email copied to clipboard!</p>
          )}
        </div>
      </div>
    </>
  );
}
