import Navbar from '../../components/Navbar';

export default function About() {
  return (
    <div className="page-shell">
      <Navbar />

      {/* About Section */}
      <main className="about">
        <p className="about-label">About Me</p>
        <h1 className="about-title">Hassan Mahmud</h1>

        <div className="about-grid">
          {/* LEFT: short description (edit the text here) */}
          <section className="about-text" aria-label="About me">
            <p>
              Hassan Mahmud is a web developer building fast, responsive, and user-friendly websites and web
              apps. He combines modern front-end craft with AI tools to take an
              idea from first sketch to a live site.
            </p>
            <p>
              His work spans e-commerce showcases, logistics and supply chain platforms, entertainment and
              scoring apps, an AI caption generator, an anonymous feedback platform, and hospitality sites
              such as a coffee shop and bakery.
            </p>
            <p>
              While his work is centered on clean layouts and quick load times, he pays closest attention to
              the details: simple structure, careful typography, and interfaces that feel effortless to use.
              Whether for a small business or a new idea, his approach is guided by clarity, restraint, and craft.
            </p>
          </section>

          {/* RIGHT BOX: reserved for your image (add it here later) */}
          <section className="about-box about-box-right" aria-label="Photo of Hassan"></section>
        </div>
      </main>
    </div>
  );
}
