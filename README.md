# KET / PET / FCE Reading and Listening HTML Quiz

Interactive Cambridge reading practice board with:

- PET Reading Tests 1-4 (Parts 1-6)
- FCE Reading Tests 1-4 (Parts 1-3)
- Cambridge English First for Schools 3, Tests 1-4 (Reading Parts 5-7)
- GEPT Basic 全民英檢初級 Reading, 完全攻略本 模擬測驗 1-5 (Parts 1-3, 35 questions each; same in-text answering, word look-up and instant 中文解析 as the FCE tests) — data in `data-gept-basic.js`
- A2 Key (KET) Listening Tests 2-8 (Parts 1-5, Questions 1-25)
- B1 Preliminary (PET) for Schools Listening Tests 11-17 (Parts 1-4, Questions 1-25)
- KS2 SATs English Reading 2025, 2024, 2023, 2022, 2019, 2018–2003 (3–6 texts, 50 marks each; no tests were held in 2020 or 2021): questions and mark schemes transcribed; the reading texts themselves are third-party copyright, so each text links to the official reading booklet page, with a key-vocabulary list (POS, easy English definition, 繁體中文, tap 🔊 to hear) and tap-to-look-up words in the questions — data in `data-ks2-sats.js`, renderer in `ks2.js` / `ks2.css`
- KS2 SATs Grammar & Punctuation (SPaG Paper 1) 2025, 2024, 2023, 2022, 2019, 2018–2013 (50 questions each; Paper 1 began in 2013): tick, tap-to-circle/underline, drop-down, type-in and punctuate-the-sentence questions checked exactly as the mark scheme requires, with English and 中文 explanations; open answers are self-marked against the model answer
- B2 First (FCE) Listening Tests 49-67 (Parts 1-4, Questions 1-30)
- Embedded original listening video with part and question time links
- Question-aligned answer evidence and study notes
- All reading tests (PET 1-4, FCE 1-4, First for Schools 3) use the same two-column layout as the listening tests: clean passage text on the left, questions and options on the right
- Single-question parts show the answer the moment an option is chosen; multiple matching and gapped-text parts reveal answers only after every question in the section is answered
- PET and FCE reading: tap any B1/B2-level word or phrase to hear it (browser speech) and see part of speech, a short English definition and the 繁體中文 meaning
- Clean text for every reading page lives in `pipeline/fce-reading/pages/*.txt` (PET pages are `pet<test>-<page>.txt`)
- Immediate feedback and saved progress
- Clickable vocabulary with Traditional Chinese meanings
- A per-test vocabulary review list stored in the browser

Open the published site through GitHub Pages or serve this folder with any static web server.

Direct links: `#ks2-reading`, `#ks2-spag` (and `#ks2/ks2-2025`, `#ks2/spag-2025` for a single paper), `#ket-listening`, `#pet-listening`, `#fce-listening`, `#fce-reading`, `#gept-reading` and `#pet-reading` open the board at that section.
