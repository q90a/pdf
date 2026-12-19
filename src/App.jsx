
import React, { useState } from "react";
import createModule from "@soulehshaikh99/qpdf-wasm";
import wasmUrl from "@soulehshaikh99/qpdf-wasm/dist/qpdf.wasm?url";

import {
  FileText, Files, Scissors, Minimize2, Image, RotateCw,
  ShieldCheck, Unlock, FileType, ArrowRight, UploadCloud,
  Zap, Lock, Globe, Menu, X, Download
} from "lucide-react";

import "./style.css";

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
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function addFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);

    const pdfFiles = selected.filter(
      file =>
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf")
    );

    setFiles(current => [...current, ...pdfFiles]);
    setMessage("");
    setError("");

    if (pdfFiles.length !== selected.length) {
      setError("Only PDF files are accepted.");
    }
  }

  function removeFile(index) {
    setFiles(current => current.filter((_, i) => i !== index));
    setError("");
    setMessage("");
  }

  async function mergePDFs() {
    if (files.length < 2) {
      setError("Please select at least 2 PDF files.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    let qpdf;
    const inputPaths = [];
    let outputUrl = null;

    try {
      // Start QPDF WebAssembly
      qpdf = await createModule({
        locateFile: () => wasmUrl
      });

      // Load selected PDFs into QPDF virtual filesystem
      for (let i = 0; i < files.length; i++) {
        const path = `/input_${i}.pdf`;
        const bytes = new Uint8Array(
          await files[i].arrayBuffer()
        );

        qpdf.FS.writeFile(path, bytes);
        inputPaths.push(path);
      }

      // Merge all PDF files in their selected order
      const args = [
        "--empty",
        "--pages",
        ...inputPaths,
        "--",
        "/KivPDF-Merged.pdf"
      ];

      const exitCode = qpdf.callMain(args);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(
          `QPDF failed with exit code ${exitCode}.`
        );
      }

      // Read merged PDF
      const output = qpdf.FS.readFile("/KivPDF-Merged.pdf");

      const blob = new Blob([output], {
        type: "application/pdf"
      });

      outputUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = outputUrl;
      link.download = "KivPDF-Merged.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setMessage(
        exitCode === 3
          ? "PDF merged, but QPDF reported warnings. Please check the result."
          : "Your PDF files have been merged successfully!"
      );

    } catch (err) {
      console.error("QPDF merge error:", err);
      setError(
        "Merge error: " + (err.message || "Unknown error")
      );
    } finally {
      // Release temporary files and memory
      if (qpdf) {
        for (const path of inputPaths) {
          try {
            qpdf.FS.unlink(path);
          } catch {}
        }

        try {
          qpdf.FS.unlink("/KivPDF-Merged.pdf");
        } catch {}
      }

      if (outputUrl) {
        setTimeout(() => URL.revokeObjectURL(outputUrl), 60000);
      }

      setLoading(false);
    }
  }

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

        <a className="header-button" href="#merge">
          Get Started <ArrowRight size={16} />
        </a>

        <button className="menu-button" aria-label="Menu">
          <Menu />
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow">
            <Zap size={15} /> SIMPLE. FAST. SECURE.
          </div>

          <h1>
            All your PDF tools.<br />
            <span>One simple place.</span>
          </h1>

          <p>
            Everything you need to work with PDF files.
            Free, easy to use, and secure.
          </p>

          <div className="upload-box" id="merge">
            <div className="upload-icon">
              <UploadCloud size={36} />
            </div>

            <h2>Merge PDF files</h2>
            <p>Select two or more PDF files to combine them.</p>

            <label className="upload-button">
              Choose PDF Files
              <input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={event => {
                  addFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>

            {files.length > 0 && (
              <div style={{
                width: "100%",
                marginTop: 20,
                textAlign: "left"
              }}>
                <strong>
                  {files.length} PDF file(s) selected
                </strong>

                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: 10,
                      marginTop: 8,
                      background: "#f3f3f3",
                      borderRadius: 8
                    }}
                  >
                    <span style={{ overflowWrap: "anywhere" }}>
                      {index + 1}. {file.name}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      style={{
                        border: 0,
                        background: "transparent",
                        cursor: "pointer"
                      }}
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="upload-button"
                  onClick={mergePDFs}
                  disabled={loading}
                  style={{
                    marginTop: 18,
                    border: 0,
                    cursor: loading ? "wait" : "pointer"
                  }}
                >
                  {loading ? "Merging PDFs..." : "Merge & Download PDF"}
                  {!loading && <Download size={17} />}
                </button>
              </div>
            )}

            {message && (
              <p role="status" style={{
                color: "green",
                marginTop: 15
              }}>
                {message}
              </p>
            )}

            {error && (
              <p role="alert" style={{
                color: "red",
                marginTop: 15
              }}>
                {error}
              </p>
            )}

            <small>
              <Lock size={13} /> Your files are processed in your browser
            </small>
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

            <a href="#tools">
              Explore tools <ArrowRight size={16} />
            </a>
          </div>

          <div className="tools-grid">
            {tools.map(tool => {
              const Icon = tool.icon;

              return (
                <article
                  className="tool-card"
                  key={tool.name}
                  onClick={() =>
                    tool.name === "Merge PDF" &&
                    document.getElementById("merge")?.scrollIntoView({
                      behavior: "smooth"
                    })
                  }
                  style={{
                    cursor: tool.name === "Merge PDF" ? "pointer" : "default"
                  }}
                >
                  <div className="tool-icon">
                    <Icon size={23} />
                  </div>

                  <h3>{tool.name}</h3>
                  <p>{tool.desc}</p>

                  <span className="card-arrow">
                    <ArrowRight size={18} />
                  </span>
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
            <div>
              <ShieldCheck />
              <h3>Privacy First</h3>
              <p>Your documents deserve secure handling.</p>
            </div>

            <div>
              <Zap />
              <h3>Lightning Fast</h3>
              <p>Simple tools with a smooth experience.</p>
            </div>

            <div>
              <Globe />
              <h3>Anywhere Access</h3>
              <p>Use KivPDF on desktop, tablet, or mobile.</p>
            </div>
          </div>
        </section>

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>
      </main>

      <footer id="about">
        <a className="logo footer-logo" href="#">
          <span className="logo-icon"><FileText /></span>
          KivPDF
        </a>

        <p>Simple PDF tools for everyone.</p>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} KivPDF. All rights reserved.
          </span>
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
