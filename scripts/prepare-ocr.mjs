import { mkdir, copyFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
const require = createRequire(import.meta.url);
const out = new URL("../public/ocr/", import.meta.url);
await mkdir(out, { recursive: true });
const tesseract = dirname(require.resolve("tesseract.js/package.json"));
const core = dirname(require.resolve("tesseract.js-core/package.json"));
const data = dirname(require.resolve("@tesseract.js-data/eng/package.json"));
await copyFile(
  join(tesseract, "dist/worker.min.js"),
  new URL("worker.min.js", out),
);
for (const file of await readdir(core)) {
  if (/^tesseract-core.*\.(wasm|js)$/.test(file))
    await copyFile(join(core, file), new URL(file, out));
}
await copyFile(
  join(data, "4.0.0_best_int/eng.traineddata.gz"),
  new URL("eng.traineddata.gz", out),
);
console.log(
  "OCR preparado: worker, WASM e idioma inglés disponibles localmente.",
);
