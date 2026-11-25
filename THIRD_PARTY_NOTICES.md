# Third-party notices

## OCR resources

The locally served OCR runtime is generated from the exact npm packages locked
in `package-lock.json`. The detailed file-to-package mapping, provenance and
SHA-256 for the English trained model are in
[`third-party/ocr/NOTICE.md`](third-party/ocr/NOTICE.md).

- Tesseract.js 7.0.0: Apache-2.0.
- Tesseract.js Core 7.0.0: Apache-2.0.
- `@tesseract.js-data/eng` 1.0.0 wrapper: MIT; its distributed
  `4.0.0_best_int/eng.traineddata.gz` model is Apache-2.0.

`npm ci` runs `scripts/prepare-ocr.mjs`, which copies the applicable complete
license texts and the notice into `public/ocr/licenses/` beside the generated
resources. `public/ocr/` is intentionally generated and ignored by Git.
