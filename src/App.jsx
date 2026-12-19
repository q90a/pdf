
import React from "react";
import {
  FileText,
  Files,
  Scissors,
  Minimize2,
  Image,
  RotateCw,
  ShieldCheck,
  Unlock,
  FileType,
  ArrowRight,
  UploadCloud,
  Zap,
  Lock,
  Globe,
  Menu
} from "lucide-react";

const tools = [
  { name: "Merge PDF", desc: "Combine multiple PDF files into one.", icon: Files },
  { name: "Split PDF", desc: "Separate pages into individual files.", icon: Scissors },
  { name: "Compress PDF", desc: "Reduce PDF file size easily.", icon: Minimize2 },
  { name: "PDF to JPG", desc: "Convert PDF pages into images.", icon: Image },
  { name: "Rotate PDF", desc: "Rotate PDF pages in seconds.", icon: RotateCw },
  { name: "Protect PDF", desc: "Secure your PDF documents.", icon: ShieldCheck },
  { name: "Unlock PDF", desc: "Remove PDF restrictions.", icon: Unlock },
  { name: "JPG to PDF", desc: "Turn images into PDF files.", icon: FileType }
];

function App() {
  return (
    <div className="site">
      <header className="header">
        <a className="logo" href="#">
          <span className="logo-icon"><FileText size={25} /></span>
          <span>Kiv<span>PDF</span></span>
        </a>

        <nav>
          <a href="#tools">All Tools</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>

        <a className="header-button" href="#tools">Get Started <ArrowRight size={16} /></a>
        <button className="menu-button" aria-label="Menu"><Menu /></button>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><Zap size={15} /> SIMPLE. FAST. SECURE.</div>
          <h1>All your PDF tools.<br /><span>One simple place.</span></h1>
          <p>Everything you need to work with PDF files. Free, easy to use, and secure.</p>

          <div className="upload-box">
            <div className="upload-icon"><UploadCloud size={36} /></div>
            <h2>Drop your files here</h2>
            <p>or choose a file from your device</p>
            <label className="upload-button">
              Choose Files
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple />
            </label>
            <small><Lock size={13} /> Your files are processed securely</small>
          </div>

          <div className="trust-row">
            <span><ShieldCheck size={16} /> Secure Processing</span>
            <span><Zap size={16} /> Fast & Easy</span>
            <span><Globe size={16} /> Works Everywhere</span>
          </div>
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>

        <section className="tools-section" id="tools">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR PDF WORKSPACE</span>
              <h2>Everything you need</h2>
              <p>Powerful PDF tools, made simple.</p>
            </div>
            <a href="#tools">Explore tools <ArrowRight size={16} /></a>
          </div>

          <div className="tools-grid">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <article className="tool-card" key={tool.name}>
                  <div className="tool-icon"><Icon size={23} /></div>
                  <h3>{tool.name}</h3>
                  <p>{tool.desc}</p>
                  <span className="card-arrow"><ArrowRight size={18} /></span>
                </article>
              );
            })}
          </div>
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>

        <section className="features" id="features">
          <span className="eyebrow">WHY KIVPDF?</span>
          <h2>PDF work made effortless.</h2>
          <div className="feature-grid">
            <div><ShieldCheck /><h3>Privacy First</h3><p>Your documents deserve secure handling.</p></div>
            <div><Zap /><h3>Lightning Fast</h3><p>Simple tools with a smooth experience.</p></div>
            <div><Globe /><h3>Anywhere Access</h3><p>Use KivPDF on desktop, tablet, or mobile.</p></div>
          </div>
        </section>
      </main>

      <footer id="about">
        <a className="logo footer-logo" href="#"><span className="logo-icon"><FileText /></span>KivPDF</a>
        <p>Simple PDF tools for everyone.</p>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} KivPDF. All rights reserved.</span>
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
