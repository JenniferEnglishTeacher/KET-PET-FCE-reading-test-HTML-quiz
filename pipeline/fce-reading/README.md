# FCE reading text + word lookup

- `pages/*.txt` – clean text for each FCE page image (`## part`, `# title`, `> subtitle`, `### section`, `[[9]]` gap, `[line 36]` line marker; numbered questions and lettered options one per line).
- `lex.tsv` – word lookup: `key, POS, short English definition, 繁體中文`.
- `phrases.tsv` – phrase lookup: `key, text variants (|-separated), POS, definition, 繁體中文`.
- `cands2.json` – B1+ word forms from the passages (CEFR via cefrpy).

Rebuild `data-fce-text.js` from the repo root: `python3 pipeline/fce-reading/build.py` (needs spaCy + en_core_web_sm).
