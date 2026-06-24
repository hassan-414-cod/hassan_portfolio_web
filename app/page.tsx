'use client';

import { useState, useEffect, useRef } from 'react';

interface Project {
  title: string;
  description: string;
  url: string;
  needsWhiteBg?: boolean;
}

export default function Portfolio() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showEmailBox, setShowEmailBox] = useState(false);
  const [copied, setCopied] = useState(false);
  const revealRefs = useRef<HTMLElement[]>([]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('hassanmahmood.4242@gmail.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMenuOpen(false);
  };

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.15
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, observerOptions);

    const currentRefs = revealRefs.current;
    currentRefs.forEach(ref => {
      if (ref) observer.observe(ref);
    });

    return () => {
      currentRefs.forEach(ref => {
        if (ref) observer.unobserve(ref);
      });
    };
  }, []);

  const addToRefs = (el: HTMLElement | null) => {
    if (el && !revealRefs.current.includes(el)) {
      revealRefs.current.push(el);
    }
  };

  const projects: Project[] = [
    {
      title: "Namkeen Flavor Forge",
      description: "Flavor exploration platform for snack lovers",
      url: "https://namkeen-flavor-forge.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Buy Now",
      description: "Modern e-commerce product showcase",
      url: "https://buy-now-six.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Logistics",
      description: "Logistics and supply chain management platform",
      url: "https://logistics-sand-kappa.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Logistics Pakistan",
      description: "Supply chain and logistics management UI",
      url: "https://logisitcspakistan.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Reel Score",
      description: "Movie and entertainment scoring platform",
      url: "https://reel-score.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Digital Hub",
      description: "Digital services and agency frontend",
      url: "https://digital-hub-alpha.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "AI Caption",
      description: "AI-powered caption generation tool",
      url: "https://ai-caption-five.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Anonymous Feedback",
      description: "Secure and anonymous feedback collection platform",
      url: "https://anonymousfeedback-kappa.vercel.app/",
      needsWhiteBg: true
    },
    {
      title: "Coffee Crumb Forge",
      description: "Modern coffee shop and bakery platform",
      url: "https://coffee-crumb-forge.lovable.app/",
      needsWhiteBg: true
    }
  ];

  return (
    <>
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">
          <div className="logo-circle"></div>
          HN-<span style={{ fontStyle: 'italic', fontWeight: 400 }}>Developers</span>
        </div>
        <ul className={`nav-center ${isMenuOpen ? 'active' : ''}`}>
          <li><a href="#home" className="nav-link" onClick={(e) => { e.preventDefault(); scrollToSection('home'); }}>Home</a></li>
          <li><a href="#work" className="nav-link" onClick={(e) => { e.preventDefault(); scrollToSection('work'); }}>Projects</a></li>
          <li><a href="#contact" className="nav-link" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }}>Contact</a></li>
        </ul>
        <div className="nav-action">
          <button className="btn-primary" onClick={() => scrollToSection('contact')}>Contact</button>
        </div>
        <div className="hamburger" onClick={toggleMenu}>
          <i className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="hero">
        <div className="hero-content reveal" ref={addToRefs}>
          <div className="hero-greeting">
            <span className="hero-greeting-name">Hassan Mahmud</span>
          </div>
          <h2 className="hero-title">Web Developer</h2>
          <p className="hero-bio">Building fast, responsive, and user-friendly web experiences using cutting-edge AI tools and creative design solutions. Let&apos;s bring your ideas to life with modern, premium craftsmanship.</p>
          
          <div className="hero-socials">
            <span style={{ marginRight: '10px' }}>Find Me on</span>
            <a href="#" onClick={(e) => { e.preventDefault(); setShowEmailBox(true); }} className="hero-social-icon"><i className="fas fa-envelope"></i></a>
            <a href="https://www.linkedin.com/feed/" target="_blank" rel="noopener noreferrer" className="hero-social-icon"><i className="fab fa-linkedin"></i></a>
            <a href="#" className="hero-social-icon"><i className="fab fa-github"></i></a>
          </div>

          <div className="hero-buttons">
            <button className="btn-primary" onClick={() => scrollToSection('contact')}>Hire me</button>
            <button className="btn-demo" onClick={() => scrollToSection('work')} style={{ width: 'auto' }}>Projects</button>
          </div>
        </div>
        
        <div className="hero-image-container reveal" ref={addToRefs}>
          <div className="hero-circle"></div>
          <div className="hero-circle-small"></div>
          <div className="hero-circle-medium"></div>
          <img src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Computer Setup" className="hero-image" />
        </div>
      </section>

      {/* Showcase Section */}
      <section id="work" className="showcase">
        <h2 className="section-title reveal" ref={addToRefs}>My Projects</h2>
        <div className="projects-grid">
          {projects.map((project, index) => (
            <div className="project-card reveal" ref={addToRefs} key={index} style={{ transitionDelay: `${index * 0.1}s` }}>
              <div className="preview-box skeleton">
                <iframe 
                  src={project.url} allow="camera; microphone; display-capture; clipboard-write; clipboard-read" 
                  className="preview-iframe"
                  style={{ backgroundColor: project.needsWhiteBg ? '#ffffff' : 'transparent' }}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  title={`${project.title} Preview`}
                ></iframe>
              </div>
              <h3 className="project-title">{project.title}</h3>
              <p className="project-desc">{project.description}</p>
              <button 
                className="btn-demo"
                onClick={() => setSelectedProject(project)}
              >
                View Details
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="contact">
        <div className="reveal" ref={addToRefs}>
          <h2 className="section-title">Get In Touch</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem' }}>Interested in working together? Let&apos;s connect!</p>
          <div className="contact-links">
            <a href="#" onClick={(e) => { e.preventDefault(); setShowEmailBox(true); }} className="contact-icon" title="Email">
              <i className="fas fa-envelope"></i>
            </a>
            <a href="https://www.linkedin.com/feed/" target="_blank" rel="noopener noreferrer" className="contact-icon linkedin" title="LinkedIn">
              <i className="fab fa-linkedin"></i>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-expertise">
            <h3>My Expertise:</h3>
            <ul className="expertise-list">
              <li>Next.js</li>
              <li>React</li>
              <li>React Native</li>
              <li>Firebase</li>
              <li>Backend (middleware, validations)</li>
              <li>Responsive designs</li>
            </ul>
          </div>
        </div>
        <p className="footer-copyright">&copy; 2025 Hassan Mahmud.</p>
      </footer>

      {/* Modal */}
      <div className={`modal-overlay ${selectedProject ? 'active' : ''}`} onClick={() => setSelectedProject(null)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" onClick={() => setSelectedProject(null)}>
            <i className="fas fa-times"></i>
          </button>
          {selectedProject && (
            <>
              <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#fff' }}>{selectedProject.title}</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>{selectedProject.description}</p>
              <div className="preview-box skeleton" style={{ height: '400px', marginBottom: '2rem', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: 'var(--text-muted)' }}>
                  Loading preview...
                </div>
                <iframe 
                  key={selectedProject.url}
                  src={selectedProject.url} allow="camera; microphone; display-capture; clipboard-write; clipboard-read" 
                  className="preview-iframe"
                  style={{ opacity: 1, pointerEvents: 'auto', border: 'none', width: '100%', height: '100%', position: 'relative', zIndex: 1, backgroundColor: selectedProject.needsWhiteBg ? '#ffffff' : 'transparent' }}
                  title={`${selectedProject.title} Full Preview`}
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  allowFullScreen
                ></iframe>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <a 
                  href={selectedProject.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="btn-demo"
                  style={{ width: 'auto' }}
                >
                  Open Live Site <i className="fas fa-external-link-alt" style={{ marginLeft: '0.5rem' }}></i>
                </a>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Email Modal */}
      <div className={`modal-overlay ${showEmailBox ? 'active' : ''}`} onClick={() => setShowEmailBox(false)}>
        <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center', padding: '2.5rem 2rem' }} onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" onClick={() => setShowEmailBox(false)}>
            <i className="fas fa-times"></i>
          </button>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', color: '#fff' }}>Contact Email</h3>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.05)', 
            padding: '1rem', 
            borderRadius: '12px',
            border: '1px solid var(--glass-border)',
            gap: '10px'
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.95rem', wordBreak: 'break-all', textAlign: 'left' }}>hassanmahmood.4242@gmail.com</span>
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
                flexShrink: 0
              }}
              title="Copy to clipboard"
            >
              <i className={copied ? "fas fa-check" : "fas fa-copy"}></i>
            </button>
          </div>
          {copied && <p style={{ color: '#10b981', marginTop: '1rem', fontSize: '0.9rem', animation: 'fadeInUp 0.3s forwards' }}>Email copied to clipboard!</p>}
        </div>
      </div>
    </>
  );
}
