# OCR resource notice

This distribution includes the following generated files under `public/ocr/`:

| Distributed resource | Locked source | License |
| --- | --- | --- |
| `worker.min.js` | `tesseract.js` 7.0.0 | Apache-2.0 |
| `tesseract-core*.js`, `tesseract-core*.wasm` | `tesseract.js-core` 7.0.0 | Apache-2.0 |
| `eng.traineddata.gz` | `@tesseract.js-data/eng` 1.0.0, path `4.0.0_best_int/eng.traineddata.gz` | Apache-2.0 for the trained model; the npm wrapper package declares MIT |

`eng.traineddata.gz` has SHA-256
`45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91` and
matches the file published at
<https://github.com/naptha/tessdata/blob/gh-pages/4.0.0_best_int/eng.traineddata.gz>.
The Tesseract tessdata repositories state that their trained models are
Apache-2.0 licensed. The wrapper package's `package.json` declares MIT.

The complete Apache-2.0 text and MIT text are copied beside this notice by
`scripts/prepare-ocr.mjs`. No OCR resource was modified.
