# FACTBOOK source review

This branch contains the existing 351-video catalogue and a **partial verified example set**, expanded from the original 20 records. Every page of the supplied 1,851-page `Factbook PDF.pdf` was rendered and passed through OCR. `src/data/factbookCoverage.json` records the current counts. The remaining OCR candidates are **not** a verified example corpus and are deliberately excluded from learner search.

## Reproduce the review files

Requirements: Python 3, PyMuPDF, Pillow, Tesseract with English language data. Use a separately supplied local copy of the source PDF; do not put it in Git.

```sh
python tools/factbook-ocr.py '/path/to/Factbook PDF.pdf' /path/to/page-checkpoints --workers 8
python tools/factbook-build.py '/path/to/Factbook PDF.pdf' /path/to/page-checkpoints /path/to/exports
node --test src/lib/factbookSearch.test.js
```

The first script creates one checkpoint per PDF page, including an image hash, PDF text, OCR lines, word boxes and confidence. A missing or broken checkpoint is retried. OCR can misread the heavily outlined and condensed fonts, graphical labels, Japanese captions and partially animated text. Review the rendered source before accepting any candidate. `factbook-visual-review.tsv` stores visual review records; the build preserves distinct grammatical transformations and merges an exact sentence repeated within the same chapter/number candidate. Raw OCR remains in the export, not in the learner-facing index. Counterexamples are explicitly identified. Japanese translations not present in the slide are labeled authored translations.

The number and linked video are **title/topic candidates** using the existing video catalogue, not independently playback-verified. An unconfirmed number remains null; the learner can still find its reviewed PDF example. The separate printed reference book must be supplied/located before numbering, main versus supplementary classification, and the mapping can be certified. Parts of speech and word forms derived from the local dictionary are annotation candidates, not source transcriptions. Ambiguous forms and roles are marked for review.

## Search behavior

340 of the 351 videos have explicit title/topic-based image associations. Nine untitled numbered uploads now show separately labeled reference images: eight reuse the reviewed slide of a same-chapter, same-number peer, and No.265 shows the visually reviewed adverb-order slide on PDF page 1595. These references are not indexed as video-matched examples and do not affect rankings. The wh-ever Shorts has no identified corresponding slide; the promotional video is outside the example-image scope. Playback correspondence remains unverified.

Multi-example review (chapters 4–6): visually checked the PDF slide sequences, extended existing associations with additional distinct sentences, and retained comparison/structure slides only where educationally useful. No.95 now has four distinct sentences and five source images (555, 556, 558, 559, 566). The last two supplementary themes match the lesson topic, not verified video playback. The example gallery exposes all indexed sentences in each lesson; the original PDF remains outside the application. Additional chapters still require full review.

Multi-example review (chapters 7–9): visually checked pages 788–1098, adding distinct participle, comparison and relative-clause sentences and selected explanatory variants. Missing numbered videos and ambiguous or erroneous annotations are not assigned as verified video examples. Playback correspondence remains a title/sequence-based candidate.

Multi-example review (chapters 10–13): visually checked pages 1099–1350, adding conditional, negation, question and emphasis/reported-speech examples, including dialogue responses and selected comparison slides. The numbered catalogue is unchanged; missing lesson numbers remain unassigned. Shared dialogue slides are counted once as images. Correspondence is based on source sequence and topic, not independently verified playback.

Voice commands route through `parseGrammarCommand` to the existing Grammar Search panel. Search matches indexed titles, verified text, translations, lexical forms, phrases, grammar tags, and sentence structure; title relevance prioritizes grammar explanations. Unlinked visual examples appear separately. Unverified OCR text never appears in the learner UI.
