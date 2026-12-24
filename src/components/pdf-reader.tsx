"use client";

import "pdfjs-dist/legacy/web/pdf_viewer.css";
import type { PDFViewer } from "pdfjs-dist/legacy/web/pdf_viewer.mjs";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";

const COLORS = { White: "#ffffff", Cream: "#f3e6c8", Green: "#d5e5cd", Night: "#1e1b17" };
const ASSETS = "/pdfjs"; // filled by scripts/copy-pdfjs.mjs

const isDark = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r! + 0.587 * g! + 0.114 * b! < 110;
};

/** Just the PDF and a small floating bar. Remembers page, zoom and colour on this device. */
export function PdfReader({ id, name, fileId }: { id: string; name: string; fileId: string }) {
  const root = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const viewer = useRef<PDFViewer>(null);
  const [status, setStatus] = useState("Opening the book…");
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [color, setColor] = useState(COLORS.White);
  const file = `/api/files/${fileId}`;

  useEffect(() => {
    const container = scroll.current!;
    const stop = new AbortController();
    const { signal } = stop;
    let close = () => {};

    async function open() {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      Object.assign(globalThis, { pdfjsLib: pdfjs }); // the viewer reads it from here
      const { EventBus, PDFLinkService, PDFViewer } = await import(
        "pdfjs-dist/legacy/web/pdf_viewer.mjs"
      );
      if (signal.aborted) return;
      setColor(localStorage.getItem("marfa3:paper") ?? COLORS.White);

      pdfjs.GlobalWorkerOptions.workerSrc = `${ASSETS}/pdf.worker.min.mjs`;
      const task = pdfjs.getDocument({
        url: `${file}?view=1`,
        cMapUrl: `${ASSETS}/cmaps/`,
        iccUrl: `${ASSETS}/iccs/`,
        standardFontDataUrl: `${ASSETS}/standard_fonts/`,
        wasmUrl: `${ASSETS}/wasm/`,
      });
      close = () => void task.destroy();
      task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
        if (total) setStatus(`Opening the book… ${Math.min(100, Math.round((loaded / total) * 100))}%`);
      };
      const pdf = await task.promise;
      if (signal.aborted) return;

      const eventBus = new EventBus();
      const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2 }); // new tab
      const view = new PDFViewer({
        container,
        eventBus,
        linkService,
        removePageBorders: true,
        ...{ abortSignal: signal }, // supported, but missing from the published types
      });
      viewer.current = view;
      linkService.setViewer(view);
      eventBus.on("pagesinit", () => {
        view.currentScaleValue = localStorage.getItem("marfa3:zoom") ?? "auto";
        view.currentPageNumber = Math.min(pdf.numPages, Number(localStorage.getItem(`marfa3:page:${id}`)) || 1);
        setPages(pdf.numPages);
        setPage(view.currentPageNumber);
        setStatus("");
        container.focus();
      });
      eventBus.on("pagechanging", ({ pageNumber }: { pageNumber: number }) => {
        setPage(pageNumber);
        localStorage.setItem(`marfa3:page:${id}`, String(pageNumber));
      });
      eventBus.on("scalechanging", (e: { scale: number; presetValue?: string }) => {
        setScale(e.scale);
        localStorage.setItem("marfa3:zoom", e.presetValue ?? String(e.scale));
      });
      view.setDocument(pdf);
      linkService.setDocument(pdf);

      // Zoom like any PDF reader: Ctrl and the wheel, two fingers, or + - 0
      const zoomBy = (scaleFactor: number, x: number, y: number) =>
        view.updateScale({ scaleFactor, origin: [x, y], drawingDelay: 300 });
      container.addEventListener("wheel", (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        zoomBy(Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) / 250), e.clientX, e.clientY);
      }, { passive: false, signal });
      let spread = 0;
      container.addEventListener("touchstart", () => { spread = 0; }, { passive: true, signal });
      container.addEventListener("touchmove", (e) => {
        const [a, b] = e.touches;
        if (!a || !b) return;
        e.preventDefault();
        const now = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (spread && Math.abs(now / spread - 1) < 0.02) return;
        if (spread) zoomBy(now / spread, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
        spread = now;
      }, { passive: false, signal });
      addEventListener("keydown", (e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "+" || e.key === "=") view.increaseScale();
        else if (e.key === "-") view.decreaseScale();
        else if (e.key === "0") view.currentScaleValue = "auto";
        else return;
        e.preventDefault();
      }, { signal });
      addEventListener("resize", () => {
        if (Number.isNaN(Number(view.currentScaleValue))) view.currentScaleValue = view.currentScaleValue;
      }, { signal });
    }

    open().catch((error) => {
      if (signal.aborted) return;
      console.warn("PDF reader:", error);
      setFailed(true);
      setStatus("This PDF could not be opened here.");
    });
    return () => {
      stop.abort();
      close();
      viewer.current = null;
    };
  }, [id, file]);

  const goTo = (n: number) => {
    if (viewer.current && n >= 1 && n <= pages) viewer.current.currentPageNumber = n;
  };
  const paint = (next: string) => {
    setColor(next);
    localStorage.setItem("marfa3:paper", next);
  };
  const custom = !Object.values(COLORS).includes(color);

  return (
    <section
      ref={root}
      className={isDark(color) ? "pdf-reader dark" : "pdf-reader"}
      style={{ "--tint": color } as CSSProperties}
      aria-label={name}
    >
      <div className="pdf-scroll" ref={scroll} tabIndex={0}>
        <div className="pdfViewer" />
      </div>
      {status ? (
        <div className="pdf-status" role="status" style={{ color: isDark(color) ? "#fff" : undefined }}>
          <p>{status}</p>
          {failed ? <a className="button" href={file}>Download it instead</a> : null}
        </div>
      ) : null}
      <div className="pdf-bar" role="toolbar" aria-label="Reading tools">
        <div>
          <Link href={`/books/${id}`} aria-label="Back to the book" title="Back to the book">←</Link>
        </div>
        {pages ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                goTo(Number(new FormData(e.currentTarget).get("page")));
              }}
            >
              <button type="button" onClick={() => goTo(page - 1)} aria-label="Previous page">‹</button>
              <input key={page} name="page" type="number" min={1} max={pages} defaultValue={page} aria-label="Page" />
              <span className="muted small">/ {pages}</span>
              <button type="button" onClick={() => goTo(page + 1)} aria-label="Next page">›</button>
            </form>
            <div>
              <button type="button" onClick={() => viewer.current?.decreaseScale()} aria-label="Zoom out">−</button>
              <button
                type="button"
                className="percent"
                title="Fit to screen"
                aria-label={`Zoom ${Math.round(scale * 100)}%. Fit to screen`}
                onClick={() => { if (viewer.current) viewer.current.currentScaleValue = "auto"; }}
              >
                {Math.round(scale * 100)}%
              </button>
              <button type="button" onClick={() => viewer.current?.increaseScale()} aria-label="Zoom in">+</button>
            </div>
          </>
        ) : null}
        <div className="colors" role="group" aria-label="Page colour">
          {Object.entries(COLORS).map(([label, value]) => (
            <button
              key={label}
              type="button"
              className="swatch"
              style={{ background: value }}
              title={label}
              aria-label={`${label} page`}
              aria-pressed={color === value}
              onClick={() => paint(value)}
            />
          ))}
          <label className="swatch" title="Any colour" aria-pressed={custom}>
            <input type="color" value={color} onChange={(e) => paint(e.target.value)} aria-label="Choose any page colour" />
          </label>
        </div>
        {pages && document.fullscreenEnabled ? (
          <div className="full">
            <button
              type="button"
              aria-label="Full screen"
              title="Full screen"
              onClick={() => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())}
            >
              ⛶
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
