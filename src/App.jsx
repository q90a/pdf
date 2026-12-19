
import React, { useState } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

import createModule from "@soulehshaikh99/qpdf-wasm";
import wasmUrl from "@soulehshaikh99/qpdf-wasm/dist/qpdf.wasm?url";

import { createQpdfImageStreams } from "@lipoe/browser-qpdf";
import qpdfImageWasmUrl from "@lipoe/browser-qpdf/qpdf-image-stream.wasm?url";

import {
  FileText, Files, Scissors, Minimize2, Image, RotateCw,
  ShieldCheck, Unlock, FileType, ArrowRight, UploadCloud,
  Zap, Lock, Globe, Menu, X, Download, CheckCircle2, RefreshCw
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
  const [splitFile, setSplitFile] = useState(null);
  const [splitMode, setSplitMode] = useState("extract");
  const [pageRanges, setPageRanges] = useState("1-3");
  const [pagesPerFile, setPagesPerFile] = useState(10);

  const [compressFile, setCompressFile] = useState(null);
  const [compressionLevel, setCompressionLevel] = useState("recommended");
  const [compressionResult, setCompressionResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  function isPdf(file) {
    return file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
  }

  function addFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);
    const pdfFiles = selected.filter(isPdf);

    setFiles(current => [...current, ...pdfFiles]);
    setResult(null);
    setError(
      pdfFiles.length !== selected.length
        ? "Only PDF files are accepted."
        : ""
    );
  }

  function removeFile(index) {
    setFiles(current => current.filter((_, i) => i !== index));
    setError("");
    setResult(null);
  }

  function downloadResult() {
    if (!result?.blob) return;

    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = result.filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadSplitFile(file) {
    if (!file?.blob) return;

    const url = URL.createObjectURL(file.blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function tryAnother(type) {
    if (type === "merge") setFiles([]);
    if (type === "split") setSplitFile(null);

    if (type === "compress") {
      setCompressFile(null);
      setCompressionResult(null);
    }

    setResult(null);
    setError("");
  }

  // MERGE PDF
  async function mergePDFs() {
    if (loading) return;

    if (files.length < 2) {
      setError("Please select at least 2 PDF files.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    let qpdf;
    const inputPaths = [];

    try {
      qpdf = await createModule({
        locateFile: () => wasmUrl
      });

      for (let i = 0; i < files.length; i++) {
        const path = `/input_${i}.pdf`;

        const bytes = new Uint8Array(
          await files[i].arrayBuffer()
        );

        qpdf.FS.writeFile(path, bytes);
        inputPaths.push(path);
      }

      const outputPath = "/KivPDF-Merged.pdf";

      const exitCode = qpdf.callMain([
        "--empty",
        "--pages",
        ...inputPaths,
        "--",
        outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(
          `QPDF failed with exit code ${exitCode}.`
        );
      }

      let output;

      try {
        output = qpdf.FS.readFile(outputPath);
      } catch {
        throw new Error(
          "The merged PDF could not be created. Please check your PDF files."
        );
      }

      if (!output || output.length < 5) {
        throw new Error("The merged PDF is empty or invalid.");
      }

      setResult({
        type: "merge",
        title: "PDFs have been merged!",
        detail: `${files.length} files merged successfully`,
        blob: new Blob([output], {
          type: "application/pdf"
        }),
        filename: "KivPDF-Merged.pdf",
        downloadLabel: "Download merged PDF",
        anotherLabel: "Merge another PDF"
      });

    } catch (err) {
      console.error("QPDF merge error:", err);

      setError(
        "Merge error: " +
        (err.message || "Unknown error")
      );

    } finally {
      if (qpdf) {
        for (const path of [
          ...inputPaths,
          "/KivPDF-Merged.pdf"
        ]) {
          try {
            qpdf.FS.unlink(path);
          } catch {}
        }
      }

      setLoading(false);
    }
  }

  // SAFE PDF OPTIMIZATION
  async function compressPDF() {
    if (loading) return;

    if (!compressFile) {
      setError("Please select a PDF file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setCompressionResult(null);

    let doc;

    try {
      const originalBytes = new Uint8Array(
        await compressFile.arrayBuffer()
      );

      const engine = await createQpdfImageStreams({
        locateFile: name =>
          name.endsWith(".wasm")
            ? qpdfImageWasmUrl
            : name
      });

      const loaded = engine.loadPdf(originalBytes);

      if (!loaded.ok) {
        throw new Error(
          loaded.error || "Could not load this PDF."
        );
      }

      doc = loaded.value;

      const imagesResult = doc.getImages({
        recursive: true
      });

      if (!imagesResult.ok) {
        throw new Error(
          imagesResult.error || "Could not inspect PDF images."
        );
      }

      const outputResult = doc.writePdf({
        compressStreams: true,
        objectStreams: "generate"
      });

      if (!outputResult.ok) {
        throw new Error(
          outputResult.error || "Could not create optimized PDF."
        );
      }

      const outputBytes = outputResult.value;

      if (
        !outputBytes ||
        outputBytes.length < 5 ||
        outputBytes[0] !== 0x25 ||
        outputBytes[1] !== 0x50 ||
        outputBytes[2] !== 0x44 ||
        outputBytes[3] !== 0x46 ||
        outputBytes[4] !== 0x2D
      ) {
        throw new Error(
          "The generated file failed the basic PDF file check."
        );
      }

      const originalSize = originalBytes.length;
      const newSize = outputBytes.length;

      const saved = Math.max(
        0,
        originalSize - newSize
      );

      const percentage = originalSize > 0
        ? (saved / originalSize) * 100
        : 0;

      const reduced = newSize < originalSize;

      setCompressionResult({
        originalSize,
        newSize,
        saved,
        percentage
      });

      setResult({
        type: "compress",
        title: reduced
          ? "PDF has been optimized!"
          : "Your PDF is already optimized",
        detail: reduced
          ? "Your optimized PDF is ready to download."
          : "No size reduction was achieved, so there is no smaller file to download.",
        blob: reduced
          ? new Blob([outputBytes], {
              type: "application/pdf"
            })
          : null,
        filename: compressFile.name.replace(
          /\.pdf$/i,
          "-compressed.pdf"
        ),
        downloadLabel: "Download optimized PDF",
        anotherLabel: "Compress another PDF",
        compression: {
          originalSize,
          newSize,
          saved,
          percentage,
          reduced
        }
      });

    } catch (err) {
      console.error("PDF compression error:", err);

      setError(
        "Compression error: " +
        (err.message || "Unknown error")
      );

    } finally {
      if (doc) {
        try {
          doc.close();
        } catch {}
      }

      setLoading(false);
    }
  }

  function selectCompressFile(selectedFiles) {
    const file = Array.from(
      selectedFiles || []
    ).find(isPdf);

    setCompressFile(file || null);
    setCompressionResult(null);
    setResult(null);

    setError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  // SPLIT PDF
  function parsePageRanges(value, totalPages) {
    const pages = new Set();

    const parts = value
      .split(",")
      .map(part => part.trim());

    if (!value.trim() || parts.some(part => !part)) {
      throw new Error(
        "Enter page numbers, for example: 1,3,5-8."
      );
    }

    for (const part of parts) {
      const match = part.match(
        /^(\d+)(?:\s*-\s*(\d+))?$/
      );

      if (!match) {
        throw new Error(
          "Invalid page range. Example: 1,3,5-8."
        );
      }

      const start = Number(match[1]);
      const end = match[2]
        ? Number(match[2])
        : start;

      if (
        start < 1 ||
        end < start ||
        end > totalPages
      ) {
        throw new Error(
          `Page range ${part} is invalid. This PDF has ${totalPages} pages.`
        );
      }

      for (
        let page = start;
        page <= end;
        page++
      ) {
        pages.add(page);
      }
    }

    return Array.from(pages).sort(
      (a, b) => a - b
    );
  }

  async function splitPDF() {
    if (loading) return;

    if (!splitFile) {
      setError("Please select a PDF file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const bytes = new Uint8Array(
        await splitFile.arrayBuffer()
      );

      const sourcePdf = await PDFDocument.load(bytes);
      const totalPages = sourcePdf.getPageCount();

      if (totalPages === 0) {
        throw new Error("This PDF has no pages.");
      }

      let groups = [];

      // Extract selected pages into one PDF
      if (splitMode === "extract") {
        groups = [
          parsePageRanges(pageRanges, totalPages)
        ];
      }

      // Each page as a separate PDF
      else if (splitMode === "single") {
        groups = Array.from(
          { length: totalPages },
          (_, index) => [index + 1]
        );
      }

      // Split into groups of pages
      else if (splitMode === "chunks") {
        const size = Number(pagesPerFile);

        if (
          !Number.isInteger(size) ||
          size < 1 ||
          size > totalPages
        ) {
          throw new Error(
            `Enter a number between 1 and ${totalPages}.`
          );
        }

        for (
          let i = 1;
          i <= totalPages;
          i += size
        ) {
          const group = [];

          for (
            let j = i;
            j < Math.min(i + size, totalPages + 1);
            j++
          ) {
            group.push(j);
          }

          groups.push(group);
        }
      } else {
        throw new Error(
          "Please select a valid split method."
        );
      }

      if (!groups.length) {
        throw new Error("No pages were selected.");
      }

      const zip = new JSZip();

      const baseName = splitFile.name.replace(
        /\.pdf$/i,
        ""
      );

      const outputFiles = [];

      for (let i = 0; i < groups.length; i++) {
        const newPdf = await PDFDocument.create();

        const copiedPages = await newPdf.copyPages(
          sourcePdf,
          groups[i].map(page => page - 1)
        );

        copiedPages.forEach(page => {
          newPdf.addPage(page);
        });

        const outputBytes = await newPdf.save();

        if (!outputBytes || outputBytes.length < 5) {
          throw new Error(
            `Could not create PDF file ${i + 1}.`
          );
        }

        const fileName =
          splitMode === "extract"
            ? `${baseName}-extracted.pdf`
            : splitMode === "single"
              ? `${baseName}-page-${i + 1}.pdf`
              : `${baseName}-part-${i + 1}.pdf`;

        const blob = new Blob(
          [outputBytes],
          { type: "application/pdf" }
        );

        zip.file(fileName, outputBytes);

        outputFiles.push({
          name: fileName,
          pages: groups[i].length,
          blob
        });
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: {
          level: 3
        }
      });

      setResult({
        type: "split",
        title: "PDF split successfully!",
        detail: `${outputFiles.length} PDF files created successfully.`,
        blob: zipBlob,
        filename: `${baseName}-split.zip`,
        downloadLabel: "Download ZIP",
        anotherLabel: "Split another PDF",
        files: outputFiles
      });

    } catch (err) {
      console.error("PDF split error:", err);

      setError(
        "Split error: " +
        (err.message || "Unknown error")
      );

    } finally {
      setLoading(false);
    }
  }

  function selectSplitFile(selectedFiles) {
    const file = Array.from(
      selectedFiles || []
    ).find(isPdf);

    setSplitFile(file || null);
    setResult(null);

    setError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  return (
    <div className="site">
      <header className="header">
        <a className="logo" href="#">
          <span className="logo-icon">
            <FileText size={25} />
          </span>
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

            <p>
              Select two or more PDF files to combine them.
            </p>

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
                    <span style={{
                      overflowWrap: "anywhere"
                    }}>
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
                    cursor: loading ? "wait" : "pointer",
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {loading ? "Merging PDFs..." : "Merge PDFs"}
                </button>
              </div>
            )}

            <small>
              <Lock size={13} />
              Your files are processed in your browser
            </small>
          </div>

          <div className="trust-row">
            <span>
              <ShieldCheck size={16} /> Secure Processing
            </span>
            <span>
              <Zap size={16} /> Fast & Easy
            </span>
            <span>
              <Globe size={16} /> Works Everywhere
            </span>
          </div>
        </section>

        {/* RESULTS AND ERRORS */}
        {result && (
          <section
            role="status"
            aria-live="polite"
            style={{
              maxWidth: 700,
              margin: "30px auto",
              padding: 28,
              textAlign: "center",
              background: "#f5f5f5",
              borderRadius: 14
            }}
          >
            <CheckCircle2
              size={38}
              style={{ color: "#18864b" }}
            />

            <h2 style={{ margin: "12px 0 8px" }}>
              {result.title}
            </h2>

            <p style={{ margin: "0 0 18px" }}>
              {result.detail}
            </p>

            {/* SPLIT RESULT FILE LIST */}
            {result.type === "split" && result.files && (
              <div style={{
                textAlign: "left",
                margin: "20px 0",
                display: "grid",
                gap: 10
              }}>
                <h3 style={{ margin: "0 0 8px" }}>
                  Your split files
                </h3>

                {result.files.map((file, index) => (
                  <div
                    key={file.name}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: 14,
                      background: "#fff",
                      border: "1px solid #e5e5e5",
                      borderRadius: 10
                    }}
                  >
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      minWidth: 0
                    }}>
                      <FileText size={22} />

                      <div style={{ minWidth: 0 }}>
                        <strong style={{
                          display: "block",
                          overflowWrap: "anywhere"
                        }}>
                          {file.name}
                        </strong>

                        <small>
                          {file.pages} page(s)
                        </small>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => downloadSplitFile(file)}
                      style={{
                        border: "1px solid #ddd",
                        background: "#fff",
                        padding: "9px 12px",
                        borderRadius: 7,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        flexShrink: 0
                      }}
                    >
                      <Download size={15} />
                      Download
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* COMPRESSION DETAILS */}
            {result.type === "compress" &&
              result.compression && (
                <div style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(3, minmax(0, 1fr))",
                  gap: 10,
                  margin: "20px 0",
                  textAlign: "center"
                }}>
                  <div style={{
                    background: "#fff",
                    padding: 12,
                    borderRadius: 8
                  }}>
                    <small>Before compression</small>
                    <strong style={{
                      display: "block",
                      marginTop: 6
                    }}>
                      {(
                        result.compression.originalSize /
                        (1024 * 1024)
                      ).toFixed(2)} MB
                    </strong>
                  </div>

                  <div style={{
                    background: "#fff",
                    padding: 12,
                    borderRadius: 8
                  }}>
                    <small>After compression</small>
                    <strong style={{
                      display: "block",
                      marginTop: 6
                    }}>
                      {(
                        result.compression.newSize /
                        (1024 * 1024)
                      ).toFixed(2)} MB
                    </strong>
                  </div>

                  <div style={{
                    background: "#fff",
                    padding: 12,
                    borderRadius: 8
                  }}>
                    <small>Space saved</small>
                    <strong style={{
                      display: "block",
                      marginTop: 6
                    }}>
                      {result.compression.reduced
                        ? `${(
                            result.compression.saved /
                            (1024 * 1024)
                          ).toFixed(2)} MB (${result.compression.percentage.toFixed(1)}%)`
                        : "0 MB (0%)"}
                    </strong>
                  </div>
                </div>
              )}

            {result.blob && (
              <button
                type="button"
                className="upload-button"
                onClick={downloadResult}
                style={{
                  border: 0,
                  cursor: "pointer",
                  margin: "6px 6px"
                }}
              >
                <Download size={17} />
                {" "}{result.downloadLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => tryAnother(result.type)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 20px",
                margin: "6px",
                border: "1px solid #ccc",
                borderRadius: 8,
                background: "#fff",
                color: "#171717",
                fontWeight: 700,
                cursor: "pointer"
              }}
            >
              <RefreshCw size={16} />
              {result.anotherLabel}
            </button>
          </section>
        )}

        {error && (
          <p
            role="alert"
            style={{
              color: "red",
              textAlign: "center",
              margin: 20,
              padding: 15,
              background: "#fff1f1",
              borderRadius: 8
            }}
          >
            {error}
          </p>
        )}

        <div className="ad-container">
          <span>ADVERTISEMENT</span>
          <div>Google AdSense</div>
        </div>

        {/* SPLIT PDF */}
        <section
          className="upload-box"
          id="split"
          style={{
            maxWidth: 700,
            margin: "40px auto",
            padding: 30
          }}
        >
          <div className="upload-icon">
            <Scissors size={36} />
          </div>

          <h2>Split PDF files</h2>

          <p>
            Extract pages or divide your PDF into smaller files.
          </p>

          <label className="upload-button">
            Choose a PDF file

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectSplitFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {splitFile && (
            <p style={{
              marginTop: 15,
              overflowWrap: "anywhere"
            }}>
              <FileText size={16} />
              {" "}{splitFile.name} ·{" "}
              {(splitFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid",
            gap: 12,
            marginTop: 24,
            textAlign: "left"
          }}>
            <label>
              <input
                type="radio"
                name="splitMode"
                checked={splitMode === "extract"}
                onChange={() => setSplitMode("extract")}
              />
              {" "}Extract selected pages into one PDF
            </label>

            <label>
              <input
                type="radio"
                name="splitMode"
                checked={splitMode === "single"}
                onChange={() => setSplitMode("single")}
              />
              {" "}Each page as a separate PDF
            </label>

            <label>
              <input
                type="radio"
                name="splitMode"
                checked={splitMode === "chunks"}
                onChange={() => setSplitMode("chunks")}
              />
              {" "}Split into groups of pages
            </label>
          </div>

          {splitMode === "extract" && (
            <div style={{
              marginTop: 18,
              textAlign: "left"
            }}>
              <label htmlFor="pageRanges">
                Page numbers or ranges
              </label>

              <input
                id="pageRanges"
                type="text"
                value={pageRanges}
                onChange={event =>
                  setPageRanges(event.target.value)
                }
                placeholder="Example: 1,3,5-8"
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                  boxSizing: "border-box"
                }}
              />

              <small>
                Example: 1,3,5-8 extracts pages 1, 3, 5, 6, 7 and 8.
              </small>
            </div>
          )}

          {splitMode === "chunks" && (
            <div style={{
              marginTop: 18,
              textAlign: "left"
            }}>
              <label htmlFor="pagesPerFile">
                Pages per PDF file
              </label>

              <input
                id="pagesPerFile"
                type="number"
                min="1"
                value={pagesPerFile}
                onChange={event =>
                  setPagesPerFile(event.target.value)
                }
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                  boxSizing: "border-box"
                }}
              />
            </div>
          )}

          <button
            type="button"
            className="upload-button"
            onClick={splitPDF}
            disabled={loading || !splitFile}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !splitFile ? 0.6 : 1
            }}
          >
            {loading ? "Splitting PDF..." : "Split PDF"}
          </button>
        </section>

        {/* COMPRESS PDF */}
        <section
          className="upload-box"
          id="compress"
          style={{
            maxWidth: 700,
            margin: "40px auto",
            padding: 30
          }}
        >
          <div className="upload-icon">
            <Minimize2 size={36} />
          </div>

          <h2>Compress PDF files</h2>

          <p>
            Reduce PDF file size with safe document optimization.
            Embedded images are preserved without modification.
          </p>

          <label className="upload-button">
            Choose a PDF file

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectCompressFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {compressFile && (
            <p style={{
              marginTop: 15,
              overflowWrap: "anywhere"
            }}>
              <FileText size={16} />
              {" "}{compressFile.name} ·{" "}
              {(compressFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid",
            gap: 12,
            marginTop: 24,
            textAlign: "left"
          }}>
            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "low"}
                onChange={() => setCompressionLevel("low")}
              />
              {" "}Low – preserve original images
            </label>

            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "recommended"}
                onChange={() => setCompressionLevel("recommended")}
              />
              {" "}Recommended – safe document optimization
            </label>

            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "extreme"}
                onChange={() => setCompressionLevel("extreme")}
              />
              {" "}Extreme – same safe optimization, images preserved
            </label>
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={compressPDF}
            disabled={loading || !compressFile}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer"
            }}
          >
            {loading ? "Optimizing PDF..." : "Compress PDF"}
          </button>
        </section>

        {/* TOOLS */}
        <section className="tools-section" id="tools">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                YOUR PDF WORKSPACE
              </span>

              <h2>Everything you need</h2>

              <p>
                Powerful PDF tools, made simple.
              </p>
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
                  onClick={() => {
                    const target =
                      tool.name === "Merge PDF"
                        ? "merge"
                        : tool.name === "Split PDF"
                          ? "split"
                          : tool.name === "Compress PDF"
                            ? "compress"
                            : null;

                    if (target) {
                      document
                        .getElementById(target)
                        ?.scrollIntoView({
                          behavior: "smooth"
                        });
                    }
                  }}
                  style={{
                    cursor: [
                      "Merge PDF",
                      "Split PDF",
                      "Compress PDF"
                    ].includes(tool.name)
                      ? "pointer"
                      : "default"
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

        {/* FEATURES */}
        <section className="features" id="features">
          <span className="eyebrow">WHY KIVPDF?</span>

          <h2>PDF work made effortless.</h2>

          <div className="feature-grid">
            <div>
              <ShieldCheck />
              <h3>Privacy First</h3>
              <p>
                Your documents deserve secure handling.
              </p>
            </div>

            <div>
              <Zap />
              <h3>Lightning Fast</h3>
              <p>
                Simple tools with a smooth experience.
              </p>
            </div>

            <div>
              <Globe />
              <h3>Anywhere Access</h3>
              <p>
                Use KivPDF on desktop, tablet, or mobile.
              </p>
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
          <span className="logo-icon">
            <FileText />
          </span>
          KivPDF
        </a>

        <p>Simple PDF tools for everyone.</p>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} KivPDF. All rights reserved.
          </span>

          <span>
            Privacy · Terms · Contact
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
