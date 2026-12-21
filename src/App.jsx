import React, { useState } from "react";
import { PDFDocument, degrees } from "pdf-lib";
import JSZip from "jszip";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import createModule from "@soulehshaikh99/qpdf-wasm";
import wasmUrl from "@soulehshaikh99/qpdf-wasm/dist/qpdf.wasm?url";

import { createQpdfImageStreams } from "@lipoe/browser-qpdf";
import qpdfImageWasmUrl from "@lipoe/browser-qpdf/qpdf-image-stream.wasm?url";

import {
  FileText, Files, Scissors, Minimize2, Image, RotateCw,
  ShieldCheck, Unlock, FileType, ArrowRight, UploadCloud,
  Zap, Lock, Globe, Menu, X, Download, CheckCircle2, RefreshCw,
  Trash2, GripVertical
} from "lucide-react";

import "./style.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const tools = [
  { name: "Merge PDF", desc: "Combine multiple PDF files into one.", icon: Files },
  { name: "Split PDF", desc: "Separate pages into individual files.", icon: Scissors },
  { name: "Organize PDF", desc: "Reorder or remove PDF pages.", icon: Files },
  { name: "Remove Pages", desc: "Delete selected pages from a PDF.", icon: Trash2 },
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

  // ORGANIZE PDF STATES
  const [organizeFile, setOrganizeFile] = useState(null);
  const [organizePages, setOrganizePages] = useState([]);
  const [organizeResult, setOrganizeResult] = useState(null);
  const [organizeError, setOrganizeError] = useState("");
  const [organizeDraggedId, setOrganizeDraggedId] = useState(null);

  // REMOVE PAGES STATES
  const [removePagesFile, setRemovePagesFile] = useState(null);
  const [removePagesInput, setRemovePagesInput] = useState("");
  const [removePagesResult, setRemovePagesResult] = useState(null);
  const [removePagesError, setRemovePagesError] = useState("");

  const [compressFile, setCompressFile] = useState(null);
  const [compressionLevel, setCompressionLevel] = useState("recommended");

  const [imageFile, setImageFile] = useState(null);
  const [imageResult, setImageResult] = useState(null);
  const [imageError, setImageError] = useState("");

  // JPG TO PDF STATES
  const [jpgFiles, setJpgFiles] = useState([]);
  const [jpgResult, setJpgResult] = useState(null);
  const [jpgError, setJpgError] = useState("");

  const [rotateFile, setRotateFile] = useState(null);
  const [rotateAngle, setRotateAngle] = useState(90);
  const [rotatePages, setRotatePages] = useState("all");
  const [rotateResult, setRotateResult] = useState(null);
  const [rotateError, setRotateError] = useState("");

  const [protectFile, setProtectFile] = useState(null);
  const [protectPassword, setProtectPassword] = useState("");
  const [protectConfirm, setProtectConfirm] = useState("");
  const [protectResult, setProtectResult] = useState(null);
  const [protectError, setProtectError] = useState("");

  // UNLOCK PDF STATES
  const [unlockFile, setUnlockFile] = useState(null);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockResult, setUnlockResult] = useState(null);
  const [unlockError, setUnlockError] = useState("");

  const [loading, setLoading] = useState("");

  const [mergeResult, setMergeResult] = useState(null);
  const [splitResult, setSplitResult] = useState(null);
  const [compressResult, setCompressResult] = useState(null);

  const [mergeError, setMergeError] = useState("");
  const [splitError, setSplitError] = useState("");
  const [compressError, setCompressError] = useState("");

  function isPdf(file) {
    return file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
  }

  function addFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);
    const pdfFiles = selected.filter(isPdf);

    setFiles(current => [...current, ...pdfFiles]);
    setMergeResult(null);
    setMergeError(
      pdfFiles.length !== selected.length
        ? "Only PDF files are accepted."
        : ""
    );
  }

  function removeFile(index) {
    setFiles(current => current.filter((_, i) => i !== index));
    setMergeError("");
    setMergeResult(null);
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function downloadSplitFile(file) {
    if (!file?.blob) return;
    downloadBlob(file.blob, file.name);
  }

  function tryAnother(type) {
    if (type === "merge") {
      setFiles([]);
      setMergeResult(null);
      setMergeError("");
    }

    if (type === "split") {
      setSplitFile(null);
      setSplitResult(null);
      setSplitError("");
    }

    if (type === "organize") {
      setOrganizeFile(null);
      setOrganizePages([]);
      setOrganizeDraggedId(null);
      setOrganizeResult(null);
      setOrganizeError("");
    }

    if (type === "remove-pages") {
      setRemovePagesFile(null);
      setRemovePagesInput("");
      setRemovePagesResult(null);
      setRemovePagesError("");
    }

    if (type === "compress") {
      setCompressFile(null);
      setCompressResult(null);
      setCompressError("");
    }

    if (type === "image") {
      setImageFile(null);
      setImageResult(null);
      setImageError("");
    }

    if (type === "jpg") {
      setJpgFiles([]);
      setJpgResult(null);
      setJpgError("");
    }

    if (type === "rotate") {
      setRotateFile(null);
      setRotateResult(null);
      setRotateError("");
      setRotatePages("all");
      setRotateAngle(90);
    }

    if (type === "protect") {
      setProtectFile(null);
      setProtectPassword("");
      setProtectConfirm("");
      setProtectResult(null);
      setProtectError("");
    }

    if (type === "unlock") {
      setUnlockFile(null);
      setUnlockPassword("");
      setUnlockResult(null);
      setUnlockError("");
    }
  }

  function ResultMessage({ result, error, onAnother }) {
    if (error) {
      return (
        <div role="alert" aria-live="polite" style={{
          marginTop: 22,
          padding: 16,
          color: "#b42318",
          background: "#fff1f1",
          border: "1px solid #ffd5d5",
          borderRadius: 10,
          textAlign: "left"
        }}>
          <strong>Something went wrong</strong>
          <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>
            {error}
          </p>
        </div>
      );
    }

    if (!result) return null;

    return (
      <div role="status" aria-live="polite" style={{
        marginTop: 24,
        padding: 22,
        textAlign: "center",
        background: "#f5f5f5",
        border: "1px solid #e5e5e5",
        borderRadius: 14
      }}>
        <CheckCircle2 size={36} style={{ color: "#18864b" }} />

        <h3 style={{ margin: "10px 0 6px" }}>
          {result.title}
        </h3>

        <p style={{ margin: "0 0 16px" }}>
          {result.detail}
        </p>

        {result.type === "image" && result.images && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 14,
            margin: "20px 0"
          }}>
            {result.images.map(image => (
              <div key={image.name} style={{
                background: "#fff",
                border: "1px solid #e5e5e5",
                borderRadius: 10,
                padding: 10,
                minWidth: 0
              }}>
                <img
                  src={image.url}
                  alt={image.name}
                  style={{
                    width: "100%",
                    height: 180,
                    objectFit: "contain",
                    display: "block",
                    marginBottom: 10
                  }}
                />

                <strong style={{
                  display: "block",
                  fontSize: 13,
                  overflowWrap: "anywhere",
                  marginBottom: 8
                }}>
                  {image.name}
                </strong>

                <button
                  type="button"
                  onClick={() => downloadBlob(image.blob, image.name)}
                  style={{
                    width: "100%",
                    border: "1px solid #ddd",
                    background: "#fff",
                    padding: 9,
                    borderRadius: 7,
                    cursor: "pointer"
                  }}
                >
                  <Download size={14} /> Download JPG
                </button>
              </div>
            ))}
          </div>
        )}

        {result.type === "split" && result.files && (
          <div style={{
            textAlign: "left",
            margin: "20px 0",
            display: "grid",
            gap: 10
          }}>
            <h4 style={{ margin: "0 0 5px" }}>Your split files</h4>

            {result.files.map(file => (
              <div key={file.name} style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: 12,
                background: "#fff",
                border: "1px solid #e5e5e5",
                borderRadius: 9
              }}>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", overflowWrap: "anywhere" }}>
                    {file.name}
                  </strong>
                  <small>{file.pages} page(s)</small>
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
                  <Download size={15} /> Download
                </button>
              </div>
            ))}
          </div>
        )}

        {result.type === "compress" && result.compression && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 8,
            margin: "20px 0"
          }}>
            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>Before</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {(result.compression.originalSize / (1024 * 1024)).toFixed(2)} MB
              </strong>
            </div>

            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>After</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {(result.compression.newSize / (1024 * 1024)).toFixed(2)} MB
              </strong>
            </div>

            <div style={{ background: "#fff", padding: 10, borderRadius: 8 }}>
              <small>Saved</small>
              <strong style={{ display: "block", marginTop: 5 }}>
                {result.compression.reduced
                  ? `${(result.compression.saved / (1024 * 1024)).toFixed(2)} MB (${result.compression.percentage.toFixed(1)}%)`
                  : "0 MB (0%)"}
              </strong>
            </div>
          </div>
        )}

        {result.blob && (
          <button
            type="button"
            className="upload-button"
            onClick={() => downloadBlob(result.blob, result.filename)}
            style={{ border: 0, cursor: "pointer", margin: 6 }}
          >
            <Download size={16} /> {result.downloadLabel}
          </button>
        )}

        <button
          type="button"
          onClick={onAnother}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "13px 18px",
            margin: 6,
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
      </div>
    );
  }

  // MERGE PDF
  async function mergePDFs() {
    if (loading) return;

    if (files.length < 2) {
      setMergeError("Please select at least 2 PDF files.");
      setMergeResult(null);
      return;
    }

    setLoading("merge");
    setMergeError("");
    setMergeResult(null);

    let qpdf;
    const inputPaths = [];

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });

      for (let i = 0; i < files.length; i++) {
        const path = `/input_${i}.pdf`;
        const bytes = new Uint8Array(await files[i].arrayBuffer());
        qpdf.FS.writeFile(path, bytes);
        inputPaths.push(path);
      }

      const outputPath = "/KivPDF-Merged.pdf";
      const exitCode = qpdf.callMain([
        "--empty", "--pages", ...inputPaths, "--", outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(`QPDF failed with exit code ${exitCode}.`);
      }

      const output = qpdf.FS.readFile(outputPath);

      if (!output || output.length < 5) {
        throw new Error("The merged PDF is empty or invalid.");
      }

      setMergeResult({
        type: "merge",
        title: "PDFs have been merged!",
        detail: `${files.length} files merged successfully.`,
        blob: new Blob([output], { type: "application/pdf" }),
        filename: "KivPDF-Merged.pdf",
        downloadLabel: "Download merged PDF",
        anotherLabel: "Merge another PDF"
      });
    } catch (err) {
      console.error("QPDF merge error:", err);
      setMergeError("Merge error: " + (err.message || "Unknown error"));
    } finally {
      if (qpdf) {
        for (const path of [...inputPaths, "/KivPDF-Merged.pdf"]) {
          try { qpdf.FS.unlink(path); } catch {}
        }
      }
      setLoading("");
    }
  }

  // COMPRESS PDF
  async function compressPDF() {
    if (loading) return;

    if (!compressFile) {
      setCompressError("Please select a PDF file first.");
      return;
    }

    setLoading("compress");
    setCompressError("");
    setCompressResult(null);

    let doc;

    try {
      const originalBytes = new Uint8Array(await compressFile.arrayBuffer());

      const engine = await createQpdfImageStreams({
        locateFile: name =>
          name.endsWith(".wasm") ? qpdfImageWasmUrl : name
      });

      const loaded = engine.loadPdf(originalBytes);

      if (!loaded.ok) {
        throw new Error(loaded.error || "Could not load this PDF.");
      }

      doc = loaded.value;

      const imagesResult = doc.getImages({ recursive: true });

      if (!imagesResult.ok) {
        throw new Error(imagesResult.error || "Could not inspect PDF images.");
      }

      const outputResult = doc.writePdf({
        compressStreams: true,
        objectStreams: "generate"
      });

      if (!outputResult.ok) {
        throw new Error(outputResult.error || "Could not create optimized PDF.");
      }

      const outputBytes = outputResult.value;

      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("The generated PDF is empty or invalid.");
      }

      const originalSize = originalBytes.length;
      const newSize = outputBytes.length;
      const saved = Math.max(0, originalSize - newSize);
      const percentage = originalSize > 0 ? (saved / originalSize) * 100 : 0;
      const reduced = newSize < originalSize;

      setCompressResult({
        type: "compress",
        title: reduced ? "PDF has been optimized!" : "Your PDF is already optimized",
        detail: reduced
          ? "Your optimized PDF is ready to download."
          : "No size reduction was achieved, so there is no smaller file to download.",
        blob: reduced ? new Blob([outputBytes], { type: "application/pdf" }) : null,
        filename: compressFile.name.replace(/\.pdf$/i, "-compressed.pdf"),
        downloadLabel: "Download optimized PDF",
        anotherLabel: "Compress another PDF",
        compression: {
          originalSize, newSize, saved, percentage, reduced
        }
      });
    } catch (err) {
      console.error("PDF compression error:", err);
      setCompressError("Compression error: " + (err.message || "Unknown error"));
    } finally {
      if (doc) {
        try { doc.close(); } catch {}
      }
      setLoading("");
    }
  }

  function selectCompressFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setCompressFile(file || null);
    setCompressResult(null);
    setCompressError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  // SPLIT PDF
  function parsePageRanges(value, totalPages) {
    const pages = new Set();
    const parts = value.split(",").map(part => part.trim());

    if (!value.trim() || parts.some(part => !part)) {
      throw new Error("Enter page numbers, for example: 1,3,5-8.");
    }

    for (const part of parts) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);

      if (!match) {
        throw new Error("Invalid page range. Example: 1,3,5-8.");
      }

      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;

      if (start < 1 || end < start || end > totalPages) {
        throw new Error(
          `Page range ${part} is invalid. This PDF has ${totalPages} pages.`
        );
      }

      for (let page = start; page <= end; page++) pages.add(page);
    }

    return Array.from(pages).sort((a, b) => a - b);
  }

  // REMOVE PAGES FROM PDF
  function selectRemovePagesFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setRemovePagesFile(file || null);
    setRemovePagesResult(null);
    setRemovePagesError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  async function removePDFPages() {
    if (loading) return;

    if (!removePagesFile) {
      setRemovePagesError("Please select a PDF file first.");
      return;
    }

    setLoading("remove-pages");
    setRemovePagesError("");
    setRemovePagesResult(null);

    try {
      const bytes = new Uint8Array(await removePagesFile.arrayBuffer());
      const sourcePdf = await PDFDocument.load(bytes);
      const totalPages = sourcePdf.getPageCount();

      if (totalPages === 0) {
        throw new Error("This PDF has no pages.");
      }

      const removedPages = parsePageRanges(removePagesInput, totalPages);

      if (removedPages.length >= totalPages) {
        throw new Error("You cannot remove all pages. Keep at least one page.");
      }

      const removedSet = new Set(removedPages.map(page => page - 1));
      const remainingIndices = Array.from(
        { length: totalPages },
        (_, index) => index
      ).filter(index => !removedSet.has(index));

      const outputPdf = await PDFDocument.create();
      const copiedPages = await outputPdf.copyPages(sourcePdf, remainingIndices);
      copiedPages.forEach(page => outputPdf.addPage(page));

      const outputBytes = await outputPdf.save();

      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the updated PDF.");
      }

      setRemovePagesResult({
        title: "Pages removed successfully!",
        detail: `${removedPages.length} page(s) removed. ${remainingIndices.length} page(s) remaining.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: removePagesFile.name.replace(/\.pdf$/i, "-pages-removed.pdf"),
        downloadLabel: "Download PDF",
        anotherLabel: "Remove pages from another PDF"
      });
    } catch (err) {
      console.error("Remove PDF pages error:", err);
      setRemovePagesError("Remove pages error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  async function splitPDF() {
    if (loading) return;

    if (!splitFile) {
      setSplitError("Please select a PDF file first.");
      return;
    }

    setLoading("split");
    setSplitError("");
    setSplitResult(null);

    try {
      const bytes = new Uint8Array(await splitFile.arrayBuffer());
      const sourcePdf = await PDFDocument.load(bytes);
      const totalPages = sourcePdf.getPageCount();

      if (totalPages === 0) throw new Error("This PDF has no pages.");

      let groups = [];

      if (splitMode === "extract") {
        groups = [parsePageRanges(pageRanges, totalPages)];
      } else if (splitMode === "single") {
        groups = Array.from({ length: totalPages }, (_, index) => [index + 1]);
      } else if (splitMode === "chunks") {
        const size = Number(pagesPerFile);

        if (!Number.isInteger(size) || size < 1 || size > totalPages) {
          throw new Error(`Enter a number between 1 and ${totalPages}.`);
        }

        for (let i = 1; i <= totalPages; i += size) {
          const group = [];
          for (let j = i; j < Math.min(i + size, totalPages + 1); j++) {
            group.push(j);
          }
          groups.push(group);
        }
      } else {
        throw new Error("Please select a valid split method.");
      }

      if (!groups.length) throw new Error("No pages were selected.");

      const zip = new JSZip();
      const baseName = splitFile.name.replace(/\.pdf$/i, "");
      const outputFiles = [];

      for (let i = 0; i < groups.length; i++) {
        const newPdf = await PDFDocument.create();
        const copiedPages = await newPdf.copyPages(
          sourcePdf, groups[i].map(page => page - 1)
        );
        copiedPages.forEach(page => newPdf.addPage(page));

        const outputBytes = await newPdf.save();

        if (!outputBytes || outputBytes.length < 5) {
          throw new Error(`Could not create PDF file ${i + 1}.`);
        }

        const fileName = splitMode === "extract"
          ? `${baseName}-extracted.pdf`
          : splitMode === "single"
            ? `${baseName}-page-${i + 1}.pdf`
            : `${baseName}-part-${i + 1}.pdf`;

        const blob = new Blob([outputBytes], { type: "application/pdf" });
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
        compressionOptions: { level: 3 }
      });

      setSplitResult({
        type: "split",
        title: "PDF has been split!",
        detail: `${outputFiles.length} files created successfully.`,
        blob: zipBlob,
        filename: `${baseName}-split.zip`,
        downloadLabel: "Download split PDFs",
        anotherLabel: "Split another PDF",
        files: outputFiles
      });
    } catch (err) {
      console.error("PDF split error:", err);
      setSplitError("Split error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  function selectSplitFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setSplitFile(file || null);
    setSplitResult(null);
    setSplitError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  // ORGANIZE PDF - CREATE PAGE THUMBNAILS
  async function selectOrganizeFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);

    setOrganizeFile(file || null);
    setOrganizePages([]);
    setOrganizeResult(null);
    setOrganizeError("");

    if (!file && selectedFiles?.length) {
      setOrganizeError("Please select a valid PDF file.");
      return;
    }

    if (!file) return;

    setLoading("organize-preview");

    let pdf;

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());

      pdf = await pdfjsLib.getDocument({
        data: bytes
      }).promise;

      const pages = [];

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.42 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Your browser could not create page previews.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({
          canvasContext: context,
          viewport
        }).promise;

        pages.push({
          id: pageNumber,
          rotation: 0,
          thumbnail: canvas.toDataURL("image/jpeg", 0.78)
        });

        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }

      setOrganizePages(pages);
    } catch (err) {
      console.error("PDF preview error:", err);
      setOrganizeError(
        "Could not create page previews. " +
        (err.message || "Please try another PDF.")
      );
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }

  // REMOVE ONE PAGE
  function removeOrganizePage(pageId) {
    setOrganizePages(current =>
      current.filter(page => page.id !== pageId)
    );
    setOrganizeResult(null);
    setOrganizeError("");
  }

  // ROTATE ONE PAGE
  function rotateOrganizePage(pageId) {
    setOrganizePages(current =>
      current.map(page =>
        page.id === pageId
          ? { ...page, rotation: (page.rotation + 90) % 360 }
          : page
      )
    );
    setOrganizeResult(null);
  }

  // DRAG AND DROP PAGE ORDER
  function moveOrganizePage(targetId) {
    if (
      organizeDraggedId === null ||
      organizeDraggedId === targetId
    ) {
      setOrganizeDraggedId(null);
      return;
    }

    setOrganizePages(current => {
      const updated = [...current];
      const fromIndex = updated.findIndex(
        page => page.id === organizeDraggedId
      );
      const toIndex = updated.findIndex(
        page => page.id === targetId
      );

      if (fromIndex === -1 || toIndex === -1) return current;

      const [movedPage] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, movedPage);

      return updated;
    });

    setOrganizeDraggedId(null);
    setOrganizeResult(null);
  }

  // ORGANIZE PDF - SAVE
  async function organizePDF() {
    if (loading) return;

    if (!organizeFile) {
      setOrganizeError("Please select a PDF file first.");
      return;
    }

    if (!organizePages.length) {
      setOrganizeError("Keep at least one page in your PDF.");
      return;
    }

    setLoading("organize");
    setOrganizeError("");
    setOrganizeResult(null);

    try {
      const bytes = new Uint8Array(await organizeFile.arrayBuffer());
      const sourcePdf = await PDFDocument.load(bytes);

      const outputPdf = await PDFDocument.create();

      const copiedPages = await outputPdf.copyPages(
        sourcePdf,
        organizePages.map(page => page.id - 1)
      );

      copiedPages.forEach((page, index) => {
        const rotation = organizePages[index].rotation;
        const currentAngle = page.getRotation().angle;

        page.setRotation(
          degrees((currentAngle + rotation) % 360)
        );

        outputPdf.addPage(page);
      });

      const outputBytes = await outputPdf.save();

      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the organized PDF.");
      }

      setOrganizeResult({
        title: "PDF pages organized successfully!",
        detail: `${organizePages.length} page(s) saved in your selected order.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: organizeFile.name.replace(/\.pdf$/i, "-organized.pdf"),
        downloadLabel: "Download organized PDF",
        anotherLabel: "Organize another PDF"
      });
    } catch (err) {
      console.error("PDF organization error:", err);
      setOrganizeError(
        "Organization error: " + (err.message || "Unknown error")
      );
    } finally {
      setLoading("");
    }
  }

  // PDF TO JPG
    function selectImagePdf(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setImageFile(file || null);
    setImageResult(null);
    setImageError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  async function convertPdfToJpg() {
    if (loading) return;

    if (!imageFile) {
      setImageError("Please select a PDF file first.");
      return;
    }

    setLoading("image");
    setImageError("");
    setImageResult(null);

    let pdf;

    try {
      const bytes = new Uint8Array(await imageFile.arrayBuffer());

      pdf = await pdfjsLib.getDocument({
        data: bytes
      }).promise;

      const zip = new JSZip();
      const images = [];
      const baseName = imageFile.name.replace(/\.pdf$/i, "");

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.6 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Your browser could not create an image canvas.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        await page.render({
          canvasContext: context,
          viewport
        }).promise;

        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            result => result
              ? resolve(result)
              : reject(new Error("Could not create JPG image.")),
            "image/jpeg",
            0.90
          );
        });

        const fileName = `${baseName}-page-${pageNumber}.jpg`;
        const url = URL.createObjectURL(blob);

        zip.file(fileName, blob);
        images.push({ name: fileName, blob, url });

        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }

      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 3 }
      });

      setImageResult({
        type: "image",
        title: "PDF converted to JPG!",
        detail: `${images.length} JPG image(s) created successfully.`,
        blob: zipBlob,
        filename: `${baseName}-images.zip`,
        downloadLabel: "Download all JPG images (ZIP)",
        anotherLabel: "Convert another PDF",
        images
      });
    } catch (err) {
      console.error("PDF to JPG error:", err);
      setImageError(
        "Conversion error: " + (err.message || "Could not convert this PDF.")
      );
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      setLoading("");
    }
  }

  // JPG TO PDF
  function selectJpgFiles(selectedFiles) {
    const selected = Array.from(selectedFiles || []);

    const validFiles = selected.filter(file => {
      const name = file.name.toLowerCase();
      return (
        ["image/jpeg", "image/png"].includes(file.type) ||
        /\.(jpe?g|png)$/.test(name)
      );
    });

    setJpgFiles(current => [...current, ...validFiles]);
    setJpgResult(null);
    setJpgError(
      validFiles.length !== selected.length
        ? "Only JPG, JPEG and PNG images are accepted."
        : ""
    );
  }

  function removeJpgFile(index) {
    setJpgFiles(current => current.filter((_, i) => i !== index));
    setJpgResult(null);
    setJpgError("");
  }

  async function convertJpgToPdf() {
    if (loading) return;

    if (!jpgFiles.length) {
      setJpgError("Please select at least one image.");
      return;
    }

    setLoading("jpg");
    setJpgError("");
    setJpgResult(null);

    try {
      const pdf = await PDFDocument.create();

      for (const file of jpgFiles) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const name = file.name.toLowerCase();

        let embeddedImage;

        if (name.endsWith(".png") || file.type === "image/png") {
          embeddedImage = await pdf.embedPng(bytes);
        } else {
          embeddedImage = await pdf.embedJpg(bytes);
        }

        const page = pdf.addPage([
          embeddedImage.width,
          embeddedImage.height
        ]);

        page.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: embeddedImage.width,
          height: embeddedImage.height
        });
      }

      const outputBytes = await pdf.save();

      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the PDF file.");
      }

      setJpgResult({
        title: "Images converted to PDF!",
        detail: `${jpgFiles.length} image(s) added successfully.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: "KivPDF-Images.pdf",
        downloadLabel: "Download PDF",
        anotherLabel: "Convert another set of images"
      });
    } catch (err) {
      console.error("JPG to PDF error:", err);
      setJpgError(
        "Conversion error: " + (err.message || "Could not convert these images.")
      );
    } finally {
      setLoading("");
    }
  }

  // ROTATE PDF
  function selectRotateFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);
    setRotateFile(file || null);
    setRotateResult(null);
    setRotateError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  async function rotatePDF() {
    if (loading) return;

    if (!rotateFile) {
      setRotateError("Please select a PDF file first.");
      return;
    }

    setLoading("rotate");
    setRotateError("");
    setRotateResult(null);

    try {
      const bytes = new Uint8Array(await rotateFile.arrayBuffer());
      const pdf = await PDFDocument.load(bytes);
      const pages = pdf.getPages();

      if (!pages.length) {
        throw new Error("This PDF has no pages.");
      }

      let selectedPages = [];

      if (rotatePages.trim().toLowerCase() === "all") {
        selectedPages = pages.map((_, index) => index);
      } else {
        selectedPages = parsePageRanges(rotatePages, pages.length)
          .map(page => page - 1);
      }

      selectedPages.forEach(index => {
        const page = pages[index];
        const currentAngle = page.getRotation().angle;
        page.setRotation(
          degrees((currentAngle + Number(rotateAngle)) % 360)
        );
      });

      const outputBytes = await pdf.save();

      if (!outputBytes || outputBytes.length < 5) {
        throw new Error("Could not create the rotated PDF.");
      }

      setRotateResult({
        title: "PDF pages rotated successfully!",
        detail: `${selectedPages.length} page(s) rotated by ${rotateAngle} degrees.`,
        blob: new Blob([outputBytes], { type: "application/pdf" }),
        filename: rotateFile.name.replace(/\.pdf$/i, "-rotated.pdf"),
        downloadLabel: "Download rotated PDF",
        anotherLabel: "Rotate another PDF"
      });
    } catch (err) {
      console.error("PDF rotation error:", err);
      setRotateError("Rotation error: " + (err.message || "Unknown error"));
    } finally {
      setLoading("");
    }
  }

  // PROTECT PDF
  function selectProtectFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);

    setProtectFile(file || null);
    setProtectResult(null);
    setProtectError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  async function protectPDF() {
    if (loading) return;

    if (!protectFile) {
      setProtectError("Please select a PDF file first.");
      return;
    }

    if (protectPassword.length < 6) {
      setProtectError("Password must be at least 6 characters.");
      return;
    }

    if (protectPassword !== protectConfirm) {
      setProtectError("Passwords do not match.");
      return;
    }

    setLoading("protect");
    setProtectError("");
    setProtectResult(null);

    let qpdf;
    const inputPath = "/protect-input.pdf";
    const outputPath = "/protect-output.pdf";

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });

      const bytes = new Uint8Array(await protectFile.arrayBuffer());

      qpdf.FS.writeFile(inputPath, bytes);

      const ownerPassword =
        crypto.randomUUID() + crypto.randomUUID();

      const exitCode = qpdf.callMain([
        "--encrypt",
        protectPassword,
        ownerPassword,
        "256",
        "--",
        inputPath,
        outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error("QPDF could not encrypt this PDF.");
      }

      const output = qpdf.FS.readFile(outputPath);

      if (!output || output.length < 5) {
        throw new Error("The protected PDF is empty or invalid.");
      }

      setProtectResult({
        title: "PDF protected successfully!",
        detail: "Your PDF is now password protected.",
        blob: new Blob([output], { type: "application/pdf" }),
        filename: protectFile.name.replace(/\.pdf$/i, "-protected.pdf"),
        downloadLabel: "Download protected PDF",
        anotherLabel: "Protect another PDF"
      });
    } catch (err) {
      console.error("PDF protection error:", err);
      setProtectError(
        "Protection error: " + (err.message || "Unknown error")
      );
    } finally {
      if (qpdf) {
        try { qpdf.FS.unlink(inputPath); } catch {}
        try { qpdf.FS.unlink(outputPath); } catch {}
      }

      setLoading("");
    }
  }

  // UNLOCK PDF
  function selectUnlockFile(selectedFiles) {
    const file = Array.from(selectedFiles || []).find(isPdf);

    setUnlockFile(file || null);
    setUnlockResult(null);
    setUnlockError(
      !file && selectedFiles?.length
        ? "Please select a valid PDF file."
        : ""
    );
  }

  async function unlockPDF() {
    if (loading) return;

    if (!unlockFile) {
      setUnlockError("Please select a PDF file first.");
      return;
    }

    if (!unlockPassword) {
      setUnlockError("Please enter the PDF password.");
      return;
    }

    setLoading("unlock");
    setUnlockError("");
    setUnlockResult(null);

    let qpdf;
    const inputPath = "/unlock-input.pdf";
    const outputPath = "/unlock-output.pdf";

    try {
      qpdf = await createModule({ locateFile: () => wasmUrl });

      const bytes = new Uint8Array(await unlockFile.arrayBuffer());
      qpdf.FS.writeFile(inputPath, bytes);

      const exitCode = qpdf.callMain([
        `--password=${unlockPassword}`,
        "--decrypt",
        inputPath,
        outputPath
      ]);

      if (exitCode !== 0 && exitCode !== 3) {
        throw new Error(
          "Could not unlock this PDF. Check your password and try again."
        );
      }

      const output = qpdf.FS.readFile(outputPath);

      if (!output || output.length < 5) {
        throw new Error("The unlocked PDF is empty or invalid.");
      }

      const pdfHeader = String.fromCharCode(
        ...Array.from(output.slice(0, 5))
      );

      if (pdfHeader !== "%PDF-") {
        throw new Error("The generated file is not a valid PDF.");
      }

      setUnlockResult({
        title: "PDF unlocked successfully!",
        detail: "Your PDF is ready to download without its password.",
        blob: new Blob([new Uint8Array(output)], {
          type: "application/pdf"
        }),
        filename: unlockFile.name.replace(/\.pdf$/i, "-unlocked.pdf"),
        downloadLabel: "Download unlocked PDF",
        anotherLabel: "Unlock another PDF"
      });

    } catch (err) {
      console.error("PDF unlock error:", err);
      setUnlockError(
        "Unlock error: " + (
          err.message || "Could not unlock this PDF."
        )
      );
    } finally {
      if (qpdf) {
        try { qpdf.FS.unlink(inputPath); } catch {}
        try { qpdf.FS.unlink(outputPath); } catch {}
      }

      setLoading("");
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
            <div className="upload-icon"><UploadCloud size={36} /></div>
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
              <div style={{ width: "100%", marginTop: 20, textAlign: "left" }}>
                <strong>{files.length} PDF file(s) selected</strong>

                {files.map((file, index) => (
                  <div key={`${file.name}-${index}`} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    marginTop: 8,
                    background: "#f3f3f3",
                    borderRadius: 8
                  }}>
                    <span style={{ overflowWrap: "anywhere" }}>
                      {index + 1}. {file.name}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      style={{ border: 0, background: "transparent", cursor: "pointer" }}
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="upload-button"
                  onClick={mergePDFs}
                  disabled={!!loading}
                  style={{
                    marginTop: 18,
                    border: 0,
                    cursor: loading ? "wait" : "pointer",
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  {loading === "merge" ? "Merging PDFs..." : "Merge PDFs"}
                </button>

                <ResultMessage
                  result={mergeResult}
                  error={mergeError}
                  onAnother={() => tryAnother("merge")}
                />
              </div>
            )}

            {!files.length && (
              <ResultMessage
                result={mergeResult}
                error={mergeError}
                onAnother={() => tryAnother("merge")}
              />
            )}

            <small>
              <Lock size={13} />
              Your files are processed in your browser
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

        {/* SPLIT PDF */}
        <section className="upload-box" id="split" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Scissors size={36} /></div>
          <h2>Split PDF files</h2>
          <p>Extract pages or divide your PDF into smaller files.</p>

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
              <FileText size={16} /> {splitFile.name} ·{" "}
              {(splitFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{ display: "grid", gap: 12, marginTop: 24, textAlign: "left" }}>
            <label>
              <input type="radio" name="splitMode"
                checked={splitMode === "extract"}
                onChange={() => setSplitMode("extract")} />
              {" "}Extract selected pages into one PDF
            </label>

            <label>
              <input type="radio" name="splitMode"
                checked={splitMode === "single"}
                onChange={() => setSplitMode("single")} />
              {" "}Each page as a separate PDF
            </label>

            <label>
              <input type="radio" name="splitMode"
                checked={splitMode === "chunks"}
                onChange={() => setSplitMode("chunks")} />
              {" "}Split into groups of pages
            </label>
          </div>

          {splitMode === "extract" && (
            <div style={{ marginTop: 18, textAlign: "left" }}>
              <label htmlFor="pageRanges">Page numbers or ranges</label>
              <input
                id="pageRanges"
                type="text"
                value={pageRanges}
                onChange={event => setPageRanges(event.target.value)}
                placeholder="Example: 1,3,5-8"
                style={{
                  display: "block", width: "100%", padding: 12,
                  marginTop: 8, boxSizing: "border-box"
                }}
              />
              <small>Example: 1,3,5-8 extracts pages 1, 3, 5, 6, 7 and 8.</small>
            </div>
          )}

          {splitMode === "chunks" && (
            <div style={{ marginTop: 18, textAlign: "left" }}>
              <label htmlFor="pagesPerFile">Pages per PDF file</label>
              <input
                id="pagesPerFile"
                type="number"
                min="1"
                value={pagesPerFile}
                onChange={event => setPagesPerFile(event.target.value)}
                style={{
                  display: "block", width: "100%", padding: 12, marginTop: 8
                }}
              />
            </div>
          )}

          <button
            type="button"
            className="upload-button"
            onClick={splitPDF}
            disabled={!!loading || !splitFile}
            style={{
              marginTop: 22, border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !splitFile ? 0.6 : 1
            }}
          >
            {loading === "split" ? "Splitting PDF..." : "Split PDF"}
          </button>

          <ResultMessage
            result={splitResult}
            error={splitError}
            onAnother={() => tryAnother("split")}
          />
        </section>

        {/* ORGANIZE PDF */}
        <section className="upload-box" id="organize" style={{
          maxWidth: 900, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Files size={36} /></div>
          <h2>Organize PDF</h2>
          <p>
            Drag pages to reorder them, rotate individual pages,
            or remove pages you do not need.
          </p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectOrganizeFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {organizeFile && (
            <div style={{ marginTop: 20, textAlign: "left" }}>
              <p style={{ overflowWrap: "anywhere" }}>
                <FileText size={16} /> {organizeFile.name}
              </p>

              {loading === "organize-preview" && (
                <p style={{
                  padding: 16,
                  background: "#f5f5f5",
                  borderRadius: 8
                }}>
                  Creating page previews...
                </p>
              )}

              {organizePages.length > 0 && (
                <>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    margin: "20px 0 14px"
                  }}>
                    <strong>
                      {organizePages.length} page(s) selected
                    </strong>

                    <small>
                      Drag and drop pages to change their order.
                    </small>
                  </div>

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
                    gap: 14,
                    width: "100%"
                  }}>
                    {organizePages.map((page, index) => (
                      <div
                        key={page.id}
                        draggable
                        onDragStart={() => setOrganizeDraggedId(page.id)}
                        onDragOver={event => event.preventDefault()}
                        onDrop={event => {
                          event.preventDefault();
                          moveOrganizePage(page.id);
                        }}
                        onDragEnd={() => setOrganizeDraggedId(null)}
                        style={{
                          minWidth: 0,
                          padding: 10,
                          border: organizeDraggedId === page.id
                            ? "2px dashed #555"
                            : "1px solid #ddd",
                          borderRadius: 10,
                          background: organizeDraggedId === page.id
                            ? "#f0f0f0"
                            : "#fff",
                          opacity: organizeDraggedId === page.id ? 0.5 : 1,
                          cursor: "grab",
                          textAlign: "center",
                          transition: "opacity 0.15s ease"
                        }}
                      >
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 5,
                          marginBottom: 8
                        }}>
                          <span style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "#333"
                          }}>
                            Page {index + 1}
                          </span>

                          <GripVertical size={17} color="#777" />
                        </div>

                        <div style={{
                          height: 175,
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          overflow: "hidden",
                          background: "#f3f3f3",
                          borderRadius: 6,
                          padding: 5
                        }}>
                          <img
                            src={page.thumbnail}
                            alt={`Original page ${page.id}`}
                            draggable={false}
                            style={{
                              maxWidth: "100%",
                              maxHeight: "100%",
                              objectFit: "contain",
                              transform: `rotate(${page.rotation}deg)`,
                              transition: "transform 0.2s ease"
                            }}
                          />
                        </div>

                        <small style={{
                          display: "block",
                          margin: "8px 0",
                          color: "#666"
                        }}>
                          Original page {page.id}
                        </small>

                        <div style={{
                          display: "flex",
                          justifyContent: "center",
                          gap: 8
                        }}>
                          <button
                            type="button"
                            title="Rotate page clockwise"
                            aria-label={`Rotate page ${index + 1}`}
                            onClick={() => rotateOrganizePage(page.id)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 38,
                              height: 36,
                              border: "1px solid #ddd",
                              borderRadius: 7,
                              background: "#fff",
                              cursor: "pointer"
                            }}
                          >
                            <RotateCw size={17} />
                          </button>

                          <button
                            type="button"
                            title="Delete page"
                            aria-label={`Delete page ${index + 1}`}
                            onClick={() => removeOrganizePage(page.id)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 38,
                              height: 36,
                              border: "1px solid #f0caca",
                              borderRadius: 7,
                              background: "#fff5f5",
                              color: "#c62828",
                              cursor: "pointer"
                            }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {organizePages.length === 0 && (
                    <p>No pages left. Select another PDF to continue.</p>
                  )}

                  <p style={{
                    marginTop: 16,
                    padding: 12,
                    background: "#f5f5f5",
                    borderRadius: 8,
                    fontSize: 13,
                    color: "#555"
                  }}>
                    Tip: Hold a page and drag it to another position.
                    The new order will be used when you save the PDF.
                  </p>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            className="upload-button"
            onClick={organizePDF}
            disabled={
              !!loading ||
              !organizeFile ||
              organizePages.length === 0
            }
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity:
                loading ||
                !organizeFile ||
                organizePages.length === 0
                  ? 0.6
                  : 1
            }}
          >
            {loading === "organize"
              ? "Saving PDF..."
              : "Save Organized PDF"}
          </button>

          <ResultMessage
            result={organizeResult}
            error={organizeError}
            onAnother={() => tryAnother("organize")}
          />
        </section>

        {/* REMOVE PAGES */}
        <section className="upload-box" id="remove-pages" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Trash2 size={36} /></div>
          <h2>Remove Pages</h2>
          <p>Delete selected pages from your PDF and download the updated file.</p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectRemovePagesFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {removePagesFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {removePagesFile.name} ·{" "}
              {(removePagesFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid", gap: 12, marginTop: 22, textAlign: "left"
          }}>
            <label htmlFor="removePagesInput">Pages to remove</label>
            <input
              id="removePagesInput"
              type="text"
              value={removePagesInput}
              onChange={event => setRemovePagesInput(event.target.value)}
              placeholder="Example: 2,4,6-8"
              style={{ padding: 12, width: "100%", boxSizing: "border-box" }}
            />
            <small>Enter page numbers or ranges, such as 2,4,6-8. Page numbering starts at 1.</small>
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={removePDFPages}
            disabled={!!loading || !removePagesFile}
            style={{
              marginTop: 22, border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !removePagesFile ? 0.6 : 1
            }}
          >
            {loading === "remove-pages" ? "Removing pages..." : "Remove Pages"}
          </button>

          <ResultMessage
            result={removePagesResult}
            error={removePagesError}
            onAnother={() => tryAnother("remove-pages")}
          />
        </section>

        {/* COMPRESS PDF */}
        <section className="upload-box" id="compress" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Minimize2 size={36} /></div>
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
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {compressFile.name} ·{" "}
              {(compressFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{ display: "grid", gap: 12, marginTop: 24, textAlign: "left" }}>
            <label>
              <input type="radio" name="compressionLevel"
                checked={compressionLevel === "low"}
                onChange={() => setCompressionLevel("low")} />
              {" "}Low – preserve original images
            </label>

            <label>
              <input type="radio" name="compressionLevel"
                checked={compressionLevel === "recommended"}
                onChange={() => setCompressionLevel("recommended")} />
              {" "}Recommended – safe document optimization
            </label>

            <label>
              <input type="radio" name="compressionLevel"
                checked={compressionLevel === "extreme"}
                onChange={() => setCompressionLevel("extreme")} />
              {" "}Extreme – same safe optimization, images preserved
            </label>
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={compressPDF}
            disabled={!!loading || !compressFile}
            style={{
              marginTop: 22, border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !compressFile ? 0.6 : 1
            }}
          >
            {loading === "compress" ? "Optimizing PDF..." : "Compress PDF"}
          </button>

          <ResultMessage
            result={compressResult}
            error={compressError}
            onAnother={() => tryAnother("compress")}
          />
        </section>

        {/* PDF TO JPG */}
        <section className="upload-box" id="pdf-to-jpg" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Image size={36} /></div>
          <h2>PDF to JPG</h2>
          <p>Convert every page of your PDF into a high-quality JPG image.</p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectImagePdf(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {imageFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {imageFile.name} ·{" "}
              {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <button
            type="button"
            className="upload-button"
            onClick={convertPdfToJpg}
            disabled={!!loading || !imageFile}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !imageFile ? 0.6 : 1
            }}
          >
            {loading === "image" ? "Converting PDF to JPG..." : "Convert to JPG"}
          </button>

          <ResultMessage
            result={imageResult}
            error={imageError}
            onAnother={() => tryAnother("image")}
          />
        </section>

        {/* JPG TO PDF */}
        <section className="upload-box" id="jpg-to-pdf" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><FileType size={36} /></div>
          <h2>JPG to PDF</h2>
          <p>Convert JPG, JPEG and PNG images into one PDF file.</p>

          <label className="upload-button">
            Choose Images
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              onChange={event => {
                selectJpgFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {jpgFiles.length > 0 && (
            <div style={{
              width: "100%",
              marginTop: 20,
              textAlign: "left"
            }}>
              <strong>{jpgFiles.length} image(s) selected</strong>

              {jpgFiles.map((file, index) => (
                <div key={`${file.name}-${index}`} style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: 10,
                  marginTop: 8,
                  background: "#f3f3f3",
                  borderRadius: 8
                }}>
                  <span style={{ overflowWrap: "anywhere" }}>
                    {index + 1}. {file.name}
                    {" · "}
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </span>

                  <button
                    type="button"
                    onClick={() => removeJpgFile(index)}
                    aria-label={`Remove ${file.name}`}
                    style={{
                      border: 0,
                      background: "transparent",
                      cursor: "pointer",
                      flexShrink: 0
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="upload-button"
                onClick={convertJpgToPdf}
                disabled={!!loading}
                style={{
                  marginTop: 18,
                  border: 0,
                  cursor: loading ? "wait" : "pointer",
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading === "jpg" ? "Converting Images..." : "Convert to PDF"}
              </button>
            </div>
          )}

          <ResultMessage
            result={jpgResult}
            error={jpgError}
            onAnother={() => tryAnother("jpg")}
          />
        </section>

        {/* ROTATE PDF */}
        <section className="upload-box" id="rotate" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><RotateCw size={36} /></div>
          <h2>Rotate PDF</h2>
          <p>Rotate all pages or selected pages in your PDF.</p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectRotateFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {rotateFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {rotateFile.name} ·{" "}
              {(rotateFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid",
            gap: 12,
            marginTop: 22,
            textAlign: "left"
          }}>
            <label htmlFor="rotatePages">Pages to rotate</label>

            <input
              id="rotatePages"
              type="text"
              value={rotatePages}
              onChange={event => setRotatePages(event.target.value)}
              placeholder="all or 1,3,5-8"
              style={{
                padding: 12,
                width: "100%",
                boxSizing: "border-box"
              }}
            />

            <small>
              Enter "all" or page numbers such as 1,3,5-8.
            </small>

            <label htmlFor="rotateAngle">Rotation angle</label>

            <select
              id="rotateAngle"
              value={rotateAngle}
              onChange={event => setRotateAngle(Number(event.target.value))}
              style={{ padding: 12 }}
            >
              <option value={90}>90° clockwise</option>
              <option value={180}>180°</option>
              <option value={270}>270° clockwise</option>
            </select>
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={rotatePDF}
            disabled={!!loading || !rotateFile}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !rotateFile ? 0.6 : 1
            }}
          >
            {loading === "rotate" ? "Rotating PDF..." : "Rotate PDF"}
          </button>

          <ResultMessage
            result={rotateResult}
            error={rotateError}
            onAnother={() => tryAnother("rotate")}
          />
        </section>

        {/* PROTECT PDF */}
        <section className="upload-box" id="protect" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><ShieldCheck size={36} /></div>
          <h2>Protect PDF</h2>
          <p>Add a password to prevent unauthorized access to your PDF.</p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectProtectFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {protectFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {protectFile.name} ·{" "}
              {(protectFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid",
            gap: 12,
            marginTop: 22,
            textAlign: "left"
          }}>
            <label htmlFor="protectPassword">Password</label>

            <input
              id="protectPassword"
              type="password"
              value={protectPassword}
              onChange={event => setProtectPassword(event.target.value)}
              placeholder="Enter password (at least 6 characters)"
              autoComplete="new-password"
              style={{
                padding: 12,
                width: "100%",
                boxSizing: "border-box"
              }}
            />

            <label htmlFor="protectConfirm">Confirm password</label>

            <input
              id="protectConfirm"
              type="password"
              value={protectConfirm}
              onChange={event => setProtectConfirm(event.target.value)}
              placeholder="Enter password again"
              autoComplete="new-password"
              style={{
                padding: 12,
                width: "100%",
                boxSizing: "border-box"
              }}
            />
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={protectPDF}
            disabled={!!loading || !protectFile}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !protectFile ? 0.6 : 1
            }}
          >
            {loading === "protect" ? "Protecting PDF..." : "Protect PDF"}
          </button>

          <ResultMessage
            result={protectResult}
            error={protectError}
            onAnother={() => tryAnother("protect")}
          />
        </section>

        {/* UNLOCK PDF */}
        <section className="upload-box" id="unlock" style={{
          maxWidth: 700, margin: "40px auto", padding: 30
        }}>
          <div className="upload-icon"><Unlock size={36} /></div>
          <h2>Unlock PDF</h2>
          <p>Remove the password from your PDF using its current password.</p>

          <label className="upload-button">
            Choose a PDF file
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={event => {
                selectUnlockFile(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          {unlockFile && (
            <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
              <FileText size={16} /> {unlockFile.name} ·{" "}
              {(unlockFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          )}

          <div style={{
            display: "grid",
            gap: 12,
            marginTop: 22,
            textAlign: "left"
          }}>
            <label htmlFor="unlockPassword">PDF password</label>

            <input
              id="unlockPassword"
              type="password"
              value={unlockPassword}
              onChange={event => setUnlockPassword(event.target.value)}
              placeholder="Enter your current PDF password"
              autoComplete="current-password"
              style={{
                padding: 12,
                width: "100%",
                boxSizing: "border-box"
              }}
            />
          </div>

          <button
            type="button"
            className="upload-button"
            onClick={unlockPDF}
            disabled={!!loading || !unlockFile || !unlockPassword}
            style={{
              marginTop: 22,
              border: 0,
              cursor: loading ? "wait" : "pointer",
              opacity: loading || !unlockFile || !unlockPassword ? 0.6 : 1
            }}
          >
            {loading === "unlock" ? "Unlocking PDF..." : "Unlock PDF"}
          </button>

          <ResultMessage
            result={unlockResult}
            error={unlockError}
            onAnother={() => tryAnother("unlock")}
          />
        </section>

        {/* TOOLS */}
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
            {tools.map(tool => {
              const Icon = tool.icon;

              return (
                <article
                  className="tool-card"
                  key={tool.name}
                  onClick={() => {
                    const targets = {
                      "Merge PDF": "merge",
                      "Split PDF": "split",
                      "Organize PDF": "organize",
                      "Remove Pages": "remove-pages",
                      "Compress PDF": "compress",
                      "PDF to JPG": "pdf-to-jpg",
                      "JPG to PDF": "jpg-to-pdf",
                      "Rotate PDF": "rotate",
                      "Protect PDF": "protect",
                      "Unlock PDF": "unlock"
                    };

                    const target = targets[tool.name];

                    if (target) {
                      document.getElementById(target)?.scrollIntoView({
                        behavior: "smooth"
                      });
                    }
                  }}
                  style={{
                    cursor: [
                      "Merge PDF", "Split PDF", "Organize PDF", "Remove Pages",
                      "Compress PDF", "PDF to JPG", "JPG to PDF",
                      "Rotate PDF", "Protect PDF", "Unlock PDF"
                    ].includes(tool.name) ? "pointer" : "default"
                  }}
                >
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

        {/* FEATURES */}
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
          <span>© {new Date().getFullYear()} KivPDF. All rights reserved.</span>
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
