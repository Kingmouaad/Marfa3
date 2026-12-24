// PDF.js loads these while it runs: its worker, Arabic and Asian character maps,
// standard fonts and image decoders. Copied before dev and build so they always
// match the installed version.
import { cpSync, rmSync } from "node:fs";

const from = "node_modules/pdfjs-dist";
const to = "public/pdfjs";
rmSync(to, { recursive: true, force: true });
cpSync(`${from}/legacy/build/pdf.worker.min.mjs`, `${to}/pdf.worker.min.mjs`);
for (const dir of ["cmaps", "iccs", "standard_fonts", "wasm"]) {
  cpSync(`${from}/${dir}`, `${to}/${dir}`, { recursive: true });
}
