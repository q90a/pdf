
import React, { useState } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

import createModule from "@soulehshaikh99/qpdf-wasm";
import wasmUrl from "@soulehshaikh99/qpdf-wasm/dist/qpdf.wasm?url";

import { createQpdfImageStreams } from "@lipoe/browser-qpdf";
import {
  canDecode,
  toImageBitmap
} from "@lipoe/browser-qpdf/codecs";
import qpdfImageWasmUrl from "@lipoe/browser-qpdf/qpdf-image-stream.wasm?url";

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
  const [splitFile, setSplitFile] = useState(null);
  const [splitMode, setSplitMode] = useState("extract");
  const [pageRanges, setPageRanges] = useState("1-3");
  const [pagesPerFile, setPagesPerFile] = useState(10);

  const [compressFile, setCompressFile] = useState(null);
  const [compressionLevel, setCompressionLevel] = useState("recommended");
  const [compressionResult, setCompressionResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function isPdf(file) {
    return (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    );
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function addFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);
    const pdfFiles = selected.filter(isPdf);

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

  // MERGE PDF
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

    try {
      qpdf = await createModule({
        locateFile: () => wasmUrl
      });

      for (let i = 0; i < files.length; i++) {
        const path = `/input_${i}.pdf`;
        const bytes = new Uint8Array(await files[i].arrayBuffer());

        qpdf.FS.writeFile(path, bytes);
        inputPaths.push(path);
      }

      const exitCode = qpdf.callMain([
        "--empty",
        "--pages",
        ...inputPaths,
        "--",
        "/KivPDF-Merged.pdf"
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(`QPDF failed with exit code ${exitCode}.`);
      }

      const output = qpdf.FS.readFile("/KivPDF-Merged.pdf");

      downloadBlob(
        new Blob([output], { type: "application/pdf" }),
        "KivPDF-Merged.pdf"
      );

      setMessage(
        exitCode === 3
          ? "PDF merged, but QPDF reported warnings. Please check the result."
          : "Your PDF files have been merged successfully!"
      );

    } catch (err) {
      console.error("QPDF merge error:", err);
      setError("Merge error: " + (err.message || "Unknown error"));

    } finally {
      if (qpdf) {
        for (const path of [...inputPaths, "/KivPDF-Merged.pdf"]) {
          try {
            qpdf.FS.unlink(path);
          } catch {}
        }
      }

      setLoading(false);
    }
  }

  // COMPRESS PDF
  async function compressPDF() {
    if (!compressFile) {
      setError("Please select a PDF file first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setCompressionResult(null);

    let doc;

    try {
      const originalBytes = new Uint8Array(
        await compressFile.arrayBuffer()
      );

      const engine = await createQpdfImageStreams({
        locateFile: name =>
          name.endsWith(".wasm") ? qpdfImageWasmUrl : name
      });

      const loaded = engine.loadPdf(originalBytes);

      if (!loaded.ok) {
        throw new Error(loaded.error || "Could not load this PDF.");
      }

      doc = loaded.value;

      const settings = {
        low: {
          maxDimension: 3000,
          quality: 0.88
        },
        recommended: {
          maxDimension: 2000,
          quality: 0.70
        },
        extreme: {
          maxDimension: 1400,
          quality: 0.45
        }
      };

      const selected = settings[compressionLevel];

      if (!selected) {
        throw new Error("Invalid compression level.");
      }

      const imagesResult = doc.getImages({
        recursive: true
      });

      if (!imagesResult.ok) {
        throw new Error(
          imagesResult.error || "Could not inspect PDF images."
        );
      }

      let replacedImages = 0;

      const skipReasons = {
        masksOrTransparency: 0,
        unsupportedEncoding: 0,
        unsupportedColorSpace: 0,
        readFailed: 0,
        decodeFailed: 0,
        invalidStreamLength: 0,
        noSizeBenefit: 0,
        replacementFailed: 0,
        processingError: 0
      };

      const imageDiagnostics = [];
      const processed = new Set();

      for (const info of imagesResult.value) {
        const key = `${info.objId}-${info.generation}`;

        if (processed.has(key)) continue;
        processed.add(key);

        const diagnostic = {
          object: key,
          width: Number(info.width) || 0,
          height: Number(info.height) || 0,
          encoding: info.encoding?.kind || "Unknown",
          colorSpace: info.colorSpaceInfo?.family || "Unknown",
          bitsPerComponent: info.bitsPerComponent ?? "Unknown",
          storedBytes: null,
          decodedBytes: null,
          jpegBytes: null,
          decision: "Inspection started"
        };

        imageDiagnostics.push(diagnostic);

        // Measure the raw stored PDF image stream.
        try {
          const rawResult = doc.getRawStreamData(
            info.objId,
            info.generation
          );

          if (
            rawResult?.ok &&
            rawResult.value &&
            typeof rawResult.value.length === "number"
          ) {
            diagnostic.storedBytes = rawResult.value.length;
          }
        } catch (diagnosticError) {
          console.warn(
            "Raw image stream measurement failed:",
            key,
            diagnosticError
          );
        }

        const skipImage = (reason, counter) => {
          diagnostic.decision = reason;
          skipReasons[counter]++;
        };

        try {
          const masks = info.masks || {};

          if (
            masks.isStencilMask ||
            masks.softMask ||
            masks.mask ||
            masks.softMaskInData ||
            (masks.softMaskOf || []).length > 0 ||
            (masks.maskOf || []).length > 0
          ) {
            skipImage(
              "Masks or transparency",
              "masksOrTransparency"
            );
            continue;
          }

          const encoding = info.encoding?.kind;

          if (encoding !== "jpeg" && encoding !== "samples") {
            skipImage(
              "Unsupported image format",
              "unsupportedEncoding"
            );
            continue;
          }

          // Do not re-encode existing JPEG images.
          // Their original compressed stream is already JPEG data.
          if (encoding === "jpeg") {
            skipImage(
              "Original JPEG preserved",
              "noSizeBenefit"
            );
            continue;
          }

          const colorSpace = info.colorSpaceInfo?.family;
          const bits = Number(info.bitsPerComponent);

          const supportedColor =
            (colorSpace === "DeviceRGB" && bits === 8) ||
            (colorSpace === "DeviceGray" && bits === 8) ||
            (
              colorSpace === "Indexed" &&
              [1, 2, 4, 8].includes(bits)
            );

          if (!supportedColor) {
            skipImage(
              "Unsupported color space",
              "unsupportedColorSpace"
            );
            continue;
          }

          if (
            Array.isArray(info.decode) &&
            info.decode.length > 0
          ) {
            skipImage(
              "Unsupported color space: custom decode mapping",
              "unsupportedColorSpace"
            );
            continue;
          }

          const decodeCapability = canDecode(info);

          if (!decodeCapability?.ok) {
            skipImage(
              "Image decoding failed",
              "decodeFailed"
            );
            continue;
          }

          const originalWidth = Number(info.width);
          const originalHeight = Number(info.height);

          if (
            !Number.isFinite(originalWidth) ||
            !Number.isFinite(originalHeight) ||
            originalWidth < 1 ||
            originalHeight < 1
          ) {
            skipImage(
              "Invalid image dimensions",
              "processingError"
            );
            continue;
          }

          const imageResult = doc.readImage(
            info.objId,
            info.generation
          );

          if (!imageResult.ok) {
            skipImage(
              "Image read failed",
              "readFailed"
            );
            continue;
          }

          if (imageResult.value.encoding?.kind !== encoding) {
            skipImage(
              "Image read returned unexpected encoding",
              "readFailed"
            );
            continue;
          }

          const originalImageDataSize =
            imageResult.value.data?.length || 0;

          diagnostic.decodedBytes = originalImageDataSize;

          if (
            !Number.isFinite(originalImageDataSize) ||
            originalImageDataSize <= 0
          ) {
            skipImage(
              "Invalid image data size",
              "invalidStreamLength"
            );
            continue;
          }

          // The original stored stream size is required
          // for a conservative replacement decision.
          if (
            diagnostic.storedBytes === null ||
            diagnostic.storedBytes <= 0
          ) {
            skipImage(
              "Original stored stream size unavailable",
              "invalidStreamLength"
            );
            continue;
          }

          const largestSide = Math.max(
            originalWidth,
            originalHeight
          );

          const scale = Math.min(
            1,
            selected.maxDimension / largestSide
          );

          const targetWidth = Math.max(
            1,
            Math.round(originalWidth * scale)
          );

          const targetHeight = Math.max(
            1,
            Math.round(originalHeight * scale)
          );

          const bitmapResult = await toImageBitmap(
            imageResult.value,
            info,
            {
              resizeWidth: targetWidth,
              resizeHeight: targetHeight,
              resizeQuality: "high"
            }
          );

          if (!bitmapResult.ok) {
            skipImage(
              "Image decoding failed",
              "decodeFailed"
            );
            continue;
          }

          const bitmap = bitmapResult.value;

          try {
            const canvas = document.createElement("canvas");
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;

            try {
              const context = canvas.getContext("2d");

              if (!context) {
                skipImage(
                  "Canvas processing failed",
                  "processingError"
                );
                continue;
              }

              context.drawImage(
                bitmap,
                0,
                0,
                bitmap.width,
                bitmap.height
              );

              const jpegBlob = await new Promise(resolve => {
                canvas.toBlob(
                  resolve,
                  "image/jpeg",
                  selected.quality
                );
              });

              if (!jpegBlob) {
                skipImage(
                  "JPEG encoding failed",
                  "processingError"
                );
                continue;
              }

              const newImageBytes = new Uint8Array(
                await jpegBlob.arrayBuffer()
              );

              diagnostic.jpegBytes = newImageBytes.length;

              // Compare the new JPEG with the original stored stream,
              // not with the decoded image data.
              // Keep a 2% safety margin to avoid negligible changes.
              if (
                newImageBytes.length >=
                diagnostic.storedBytes * 0.98
              ) {
                skipImage(
                  "No size reduction against original stored stream",
                  "noSizeBenefit"
                );
                continue;
              }

              const replacement = doc.replaceImageStream(
                info.objId,
                info.generation,
                newImageBytes,
                {
                  width: bitmap.width,
                  height: bitmap.height,
                  bitsPerComponent: 8,
                  colorSpace: "DeviceRGB",
                  filter: "DCTDecode"
                }
              );

              if (!replacement.ok) {
                skipImage(
                  "Image replacement failed",
                  "replacementFailed"
                );
                continue;
              }

              replacedImages++;
              diagnostic.decision = "Optimized";

            } finally {
              canvas.width = 0;
              canvas.height = 0;
            }

          } finally {
            try {
              bitmap.close();
            } catch {}
          }

        } catch (imageError) {
          console.warn(
            "Image processing skipped:",
            info.objId,
            imageError
          );

          skipImage(
            "Other processing error",
            "processingError"
          );
        }
      }

      const outputResult = doc.writePdf({
        compressStreams: true,
        objectStreams: "generate"
      });

      if (!outputResult.ok) {
        throw new Error(
          outputResult.error || "Could not create compressed PDF."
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
      const saved = originalSize - newSize;

      const percentage = originalSize > 0
        ? (saved / originalSize) * 100
        : 0;

      const skippedImages = Object.values(skipReasons)
        .reduce((total, count) => total + count, 0);

      setCompressionResult({
        originalSize,
        newSize,
        saved,
        percentage,
        replacedImages,
        skippedImages,
        skipReasons,
        imageDiagnostics
      });

      if (newSize >= originalSize) {
        setMessage(
          "No overall size reduction was achieved. Your original PDF has not been replaced or downloaded."
        );
      } else {
        downloadBlob(
          new Blob([outputBytes], {
            type: "application/pdf"
          }),
          compressFile.name.replace(
            /\.pdf$/i,
            "-compressed.pdf"
          )
        );

        setMessage(
          `Compression completed. ${replacedImages} image(s) optimized and ${skippedImages} image(s) skipped.`
        );
      }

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
    const file = Array.from(selectedFiles || []).find(isPdf);

    setCompressFile(file || null);
    setCompressionResult(null);
    setMessage("");
    setError("");

    if (!file && selectedFiles?.length) {
      setError("Please select a valid PDF file.");
    }
  }

  // SPLIT PDF
  function parsePageRanges(value, totalPages) {
    const pages = new Set();
    const parts = value.split(",").map(part => part.trim());

    if (!value.trim() || parts.some(part => !part)) {
      throw new Error(
        "Enter page numbers, for example: 1,3,5-8."
      );
    }

    for (const part of parts) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);

      if (!match) {
        throw new Error(
          "Invalid page range. Example: 1,3,5-8."
        );
      }

      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;

      if (start < 1 || end < start || end > totalPages) {
        throw new Error(
          `Page range ${part} is invalid. This PDF has ${totalPages} pages.`
        );
      }

      for (let page = start; page <= end; page++) {
        pages.add(page);
      }
    }

    return Array.from(pages).sort((a, b) => a - b);
  }

  async function splitPDF() {
    if (!splitFile) {
      setError("Please select a PDF file first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    let qpdf;
    const paths = [];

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

      if (splitMode === "extract") {
        groups = [
          parsePageRanges(pageRanges, totalPages)
        ];

      } else if (splitMode === "single") {
        groups = Array.from(
          { length: totalPages },
          (_, index) => [index + 1]
        );

      } else if (splitMode === "chunks") {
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

        for (let i = 1; i <= totalPages; i += size) {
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
        throw new Error("Please select a valid split method.");
      }

      qpdf = await createModule({
        locateFile: () => wasmUrl
      });

      const inputPath = "/KivPDF-Split-Input.pdf";

      qpdf.FS.writeFile(inputPath, bytes);
      paths.push(inputPath);

      const zip = new JSZip();
      const baseName = splitFile.name.replace(/\.pdf$/i, "");

      for (let i = 0; i < groups.length; i++) {
        const outputPath = `/KivPDF-Split-${i + 1}.pdf`;
        paths.push(outputPath);

        const exitCode = qpdf.callMain([
          "--empty",
          "--pages",
          inputPath,
          groups[i].join(","),
          "--",
          outputPath
        ]);

        if (exitCode !== 0 && exitCode !== 3) {
          throw new Error(
            `QPDF failed with exit code ${exitCode}.`
          );
        }

        const outputBytes = qpdf.FS.readFile(outputPath);

        let fileName;

        if (splitMode === "extract") {
          fileName = `${baseName}-extracted.pdf`;
        } else if (splitMode === "single") {
          fileName = `${baseName}-page-${i + 1}.pdf`;
        } else {
          fileName = `${baseName}-part-${i + 1}.pdf`;
        }

        zip.file(fileName, outputBytes);
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 3 }
      });

      downloadBlob(zipBlob, `${baseName}-split.zip`);

      setMessage(
        `Successfully created ${groups.length} PDF file(s). Your ZIP download is ready.`
      );

    } catch (err) {
      console.error("PDF split error:", err);

      setError(
        "Split error: " + (err.message || "Unknown error")
      );

    } finally {
      if (qpdf) {
        for (const path of paths) {
          try {
            qpdf.FS.unlink(path);
          } catch {}
        }
      }

      setLoading(false);
    }
  }

  function selectSplitFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);

    setSplitFile(file || null);
    setMessage("");
    setError("");

    if (!file && selectedFiles?.length) {
      setError("Please select a valid PDF file.");
    }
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
              <div
                style={{
                  width: "100%",
                  marginTop: 20,
                  textAlign: "left"
                }}
              >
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
                    cursor: "pointer"
                  }}
                >
                  {loading ? "Merging PDFs..." : "Merge & Download PDF"}
                  {!loading && <Download size={17} />}
                </button>
              </div>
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
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {splitFile.name}
              {" · "}
              {(splitFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div
            style={{
              display: "grid",
              gap: 12,
              marginTop: 24,
              textAlign: "left"
            }}
          >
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
            <div style={{ marginTop: 18, textAlign: "left" }}>
              <label htmlFor="pageRanges">
                Page numbers or ranges
              </label>

              <input
                id="pageRanges"
                type="text"
                value={pageRanges}
                onChange={event => setPageRanges(event.target.value)}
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
            <div style={{ marginTop: 18, textAlign: "left" }}>
              <label htmlFor="pagesPerFile">
                Pages per PDF file
              </label>

              <input
                id="pagesPerFile"
                type="number"
                min="1"
                value={pagesPerFile}
                onChange={event => setPagesPerFile(event.target.value)}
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
              cursor: loading ? "wait" : "pointer"
            }}
          >
            {loading ? "Splitting PDF..." : "Split & Download ZIP"}
            {!loading && <Download size={17} />}
          </button>
        </section>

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
            Reduce your PDF file size with simple compression settings.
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
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {compressFile.name}
              {" · "}
              {(compressFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div
            style={{
              display: "grid",
              gap: 12,
              marginTop: 24,
              textAlign: "left"
            }}
          >
            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "low"}
                onChange={() => setCompressionLevel("low")}
              />
              {" "}Low – high image quality, light compression
            </label>

            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "recommended"}
                onChange={() => setCompressionLevel("recommended")}
              />
              {" "}Recommended – balanced image quality and size
            </label>

            <label>
              <input
                type="radio"
                name="compressionLevel"
                checked={compressionLevel === "extreme"}
                onChange={() => setCompressionLevel("extreme")}
              />
              {" "}Extreme – lower image quality, stronger compression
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
            {loading ? "Compressing PDF..." : "Compress & Download PDF"}
            {!loading && <Download size={17} />}
          </button>

          {compressionResult && (
            <div style={{ marginTop: 20, textAlign: "left" }}>
              <strong>Compression results</strong>

              <p>
                Original size:{" "}
                {(compressionResult.originalSize / (1024 * 1024)).toFixed(2)} MB
              </p>

              <p>
                New size:{" "}
                {(compressionResult.newSize / (1024 * 1024)).toFixed(2)} MB
              </p>

              {compressionResult.saved > 0 ? (
                <p>
                  Saved:{" "}
                  {(compressionResult.saved / (1024 * 1024)).toFixed(2)} MB
                  {" "}({compressionResult.percentage.toFixed(1)}%)
                </p>
              ) : (
                <p>
                  The compressed file is not smaller than the original.
                </p>
              )}

              <p>
                Images optimized: {compressionResult.replacedImages}
              </p>

              <p>
                Images skipped: {compressionResult.skippedImages}
              </p>

              <div
                style={{
                  marginTop: 18,
                  padding: 14,
                  background: "#f5f5f5",
                  borderRadius: 8
                }}
              >
                <strong>Why images were skipped</strong>

                <p>
                  Masks or transparency:{" "}
                  {compressionResult.skipReasons.masksOrTransparency}
                </p>

                <p>
                  Unsupported image format:{" "}
                  {compressionResult.skipReasons.unsupportedEncoding}
                </p>

                <p>
                  Unsupported color space:{" "}
                  {compressionResult.skipReasons.unsupportedColorSpace}
                </p>

                <p>
                  Image read failed:{" "}
                  {compressionResult.skipReasons.readFailed}
                </p>

                <p>
                  Image decoding failed:{" "}
                  {compressionResult.skipReasons.decodeFailed}
                </p>

                <p>
                  Invalid image data size:{" "}
                  {compressionResult.skipReasons.invalidStreamLength}
                </p>

                <p>
                  No size reduction:{" "}
                  {compressionResult.skipReasons.noSizeBenefit}
                </p>

                <p>
                  Replacement failed:{" "}
                  {compressionResult.skipReasons.replacementFailed}
                </p>

                <p>
                  Other processing errors:{" "}
                  {compressionResult.skipReasons.processingError}
                </p>
              </div>

              <div
                style={{
                  marginTop: 18,
                  padding: 14,
                  background: "#f5f5f5",
                  borderRadius: 8,
                  overflowX: "auto"
                }}
              >
                <strong>Image diagnostics</strong>

                <p style={{ fontSize: 13, color: "#666" }}>
                  All sizes are in bytes. Stored stream is the raw PDF image stream.
                  Decoded data is the data returned by the image reader.
                </p>

                {compressionResult.imageDiagnostics.map((item, index) => (
                  <div
                    key={`${item.object}-${index}`}
                    style={{
                      padding: 12,
                      marginTop: 10,
                      background: "#fff",
                      borderRadius: 6,
                      fontSize: 13,
                      overflowWrap: "anywhere"
                    }}
                  >
                    <strong>
                      Image {index + 1} — {item.decision}
                    </strong>

                    <p>Object: {item.object}</p>
                    <p>Dimensions: {item.width} × {item.height}</p>
                    <p>Encoding: {item.encoding}</p>
                    <p>Color space: {item.colorSpace}</p>
                    <p>Bits per component: {item.bitsPerComponent}</p>

                    <p>
                      Stored stream:{" "}
                      {item.storedBytes === null
                        ? "Unavailable"
                        : `${item.storedBytes.toLocaleString()} bytes`}
                    </p>

                    <p>
                      Decoded data:{" "}
                      {item.decodedBytes === null
                        ? "Unavailable"
                        : `${item.decodedBytes.toLocaleString()} bytes`}
                    </p>

                    <p>
                      New JPEG:{" "}
                      {item.jpegBytes === null
                        ? "Not generated"
                        : `${item.jpegBytes.toLocaleString()} bytes`}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <small>
            <Lock size={13} /> Your files are processed in your browser
          </small>
        </section>

        {message && (
          <p
            role="status"
            style={{
              color: "green",
              textAlign: "center",
              margin: 20
            }}
          >
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            style={{
              color: "red",
              textAlign: "center",
              margin: 20
            }}
          >
            {error}
          </p>
        )}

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
                  onClick={() => {
                    const target =
                      tool.name === "Merge PDF" ? "merge" :
                      tool.name === "Split PDF" ? "split" :
                      tool.name === "Compress PDF" ? "compress" :
                      null;

                    if (target) {
                      document.getElementById(target)?.scrollIntoView({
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
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
