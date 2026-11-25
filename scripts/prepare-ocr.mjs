import { mkdir, copyFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
const require = createRequire(import.meta.url);
const out = new URL("../public/ocr/", import.meta.url);
const licenses = new URL("licenses/", out);
await mkdir(out, { recursive: true });
await mkdir(licenses, { recursive: true });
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
await copyFile(
  join(tesseract, "LICENSE.md"),
  new URL("Apache-2.0.txt", licenses),
);
await copyFile(
  new URL("../third-party/ocr/tesseract-data-package-MIT.txt", import.meta.url),
  new URL("tesseract-data-package-MIT.txt", licenses),
);
await copyFile(
  new URL("../third-party/ocr/NOTICE.md", import.meta.url),
  new URL("NOTICE.md", licenses),
);
console.log(
  "OCR preparado: worker, WASM, idioma inglés y avisos de licencia disponibles localmente.",
);
