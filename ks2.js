// KS2 SATs English: Reading and Grammar & Punctuation (SPaG Paper 1) practice.
// Routes: #ks2/<id> (e.g. #ks2/ks2-2025 for reading, #ks2/spag-2025 for SPaG).
// Board sections: #ks2-reading and #ks2-spag.
// Questions and mark schemes are Crown copyright (OGL v3). Reading passages are
// third-party copyright and are not reproduced: each text links to the official booklet.
(() => {
  const READING = window.KS2_READING || [];
  const SPAG = window.KS2_SPAG || [];
  const ALL = [...READING, ...SPAG];
  const stateKey = id => `reading-lab:${id}:answers`;
  const load = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const isReading = t => !!t.texts;
  const current = () => ALL.find(t => location.hash === `#ks2/${t.id}`);
  const LETTERS = "ABCDEFGH";

  // ---- speech ----
  let voice = null;
  const pickVoice = () => { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; };
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.addEventListener?.("voiceschanged", pickVoice); }
  const speak = text => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = voice ? voice.lang : "en-GB"; if (voice) u.voice = voice; u.rate = 0.85;
    speechSynthesis.speak(u);
  };

  // ---- answer checking ----
  const norm = s => String(s ?? "").replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").replace(/\s+([,.;:!?)])/g, "$1").trim();
  const loose = s => norm(s).toLowerCase().replace(/[.!]$/, "");
  const bare = s => norm(s).toLowerCase().replace(/^[^\w']+|[^\w']+$/g, "");
  const tokens = text => String(text).split(/\s+/).filter(Boolean);
  const answered = (q, a) => {
    if (a == null) return false;
    if (q.type === "open") return a.self != null;
    if (["mcq"].includes(q.type)) return true;
    return !!a.checked;
  };
  // Returns marks scored (0..q.marks) for a checked answer.
  function score(q, a) {
    const marks = q.marks || 1;
    if (!answered(q, a)) return 0;
    const v = a.v ?? a;
    switch (q.type) {
      case "mcq": return +v === q.ans ? marks : 0;
      case "multi": { const s = [...(v || [])].sort().join(); return s === [...q.ans].sort().join() ? marks : 0; }
      case "pick": {
        const toks = tokens(q.text);
        if (q.need) { const picked = (v || []).map(i => bare(toks[i])); const ok = q.ans.map(bare);
          return picked.length === q.need && new Set(picked).size === q.need && picked.every(w => ok.includes(w)) ? marks : 0; }
        const got = (v || []).map(i => bare(toks[i])).sort().join("|");
        return got === q.ans.map(bare).sort().join("|") ? marks : 0;
      }
      case "write": {
        const given = loose(v); return q.accept.some(x => loose(x) === given) ? marks : 0;
      }
      case "fill": case "tf": case "order": case "match": case "choose": {
        const rows = q.rows.length; let right = 0;
        q.rows.forEach((_, i) => { if (rowRight(q, v, i)) right++; });
        if (right === rows) return marks;
        if (marks >= 2 && right >= rows - 1) return marks - 1;
        return 0;
      }
      case "open": return Math.min(marks, +a.self || 0);
    }
    return 0;
  }
  function rowRight(q, v, i) {
    const given = (v || [])[i];
    if (given == null || given === "") return false;
    if (q.type === "fill") return String(q.ans[i]).split("|").some(x => loose(x) === loose(given));
    if (q.type === "choose") return norm(given).toLowerCase() === norm(q.ans[i]).toLowerCase();
    return String(given) === String(q.ans[i]);
  }
  const totalMarks = t => t.questions.reduce((s, q) => s + (q.marks || 1), 0);

  // ---- board ----
  function boardHtml() {
    const card = (t, kind) => {
      const ans = load(stateKey(t.id)); const qs = t.questions;
      const done = qs.filter(q => answered(q, ans[q.n])).length;
      const pill = kind === "r" ? "KS2 Reading" : "KS2 SPaG";
      const sub = kind === "r" ? `${t.texts.length} texts · ${qs.length} questions · 50 marks` : `${qs.length} questions · 50 marks`;
      return `<a class="exam-card ks2-card ${kind === "r" ? "ks2-r" : "ks2-g"}" href="#ks2/${t.id}">
        <div class="level-pill">${pill}</div>
        <h3>${t.year} ${kind === "r" ? "Reading" : "Grammar &amp; Punctuation"}</h3><p>${sub}</p>
        <div class="progress"><span style="width:${Math.round(done / qs.length * 100)}%"></span></div>
        <small>${done} / ${qs.length} answered</small><span class="card-arrow">Start →</span>
      </a>`;
    };
    return `<section class="board-section" id="ks2-reading"><div><p class="eyebrow">UK Year 6 · B1+</p><h2>KS2 SATs Reading</h2></div><div class="card-grid">${READING.map(t => card(t, "r")).join("")}</div></section>
      <section class="board-section" id="ks2-spag"><div><p class="eyebrow">UK Year 6 · B1+</p><h2>KS2 SATs Grammar &amp; Punctuation</h2></div><div class="card-grid">${SPAG.map(t => card(t, "g")).join("")}</div></section>`;
  }

  // ---- question rendering ----
  function vocabLinker(t) {
    // Wrap words from the text's vocabulary list inside question wording.
    if (!t || !t.vocab || !t.vocab.length) return esc;
    const map = {};
    t.vocab.forEach((v, i) => { map[v[0].toLowerCase()] = i; });
    const keys = Object.keys(map).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp(`\\b(${keys.join("|")})(s|es|ed|d|ing)?\\b`, "gi");
    return s => esc(s).replace(re, (m, w) => `<span role="button" tabindex="0" class="lk ks2-lk" data-t="${t.id}" data-i="${map[w.toLowerCase()]}">${m}</span>`);
  }

  function feedback(q, a) {
    if (!answered(q, a)) return "";
    const got = score(q, a), marks = q.marks || 1;
    const verdict = q.type === "open" ? `<span class="${got ? "correct" : "incorrect"}">Self-marked: ${got} / ${marks}</span>` :
      `<span class="${got === marks ? "correct" : "incorrect"}">${got === marks ? "Correct" : got ? `Partly correct (${got} / ${marks})` : "Not quite"}</span>`;
    return `<div class="ks2-fb">${verdict}${answerLine(q)}<p>${esc(q.explain)}</p><p class="ks2-zh">${esc(q.zh)}</p></div>`;
  }
  function answerLine(q) {
    let s;
    switch (q.type) {
      case "mcq": s = `${LETTERS[q.ans]}. ${q.opts[q.ans]}`; break;
      case "multi": s = q.ans.map(i => `${LETTERS[i]}. ${q.opts[i]}`).join(" + "); break;
      case "tf": s = q.rows.map((r, i) => `${r} → ${q.cols[q.ans[i]]}`).join("<br>"); return `<p><b>Answer:</b><br>${s}</p>`;
      case "match": case "fill": case "choose": s = q.rows.map((r, i) => `${esc(r)} → <b>${esc(String((q.show || q.ans)[i]).replace(/\|/g, " / "))}</b>`).join("<br>"); return `<p><b>Answer:</b><br>${s}</p>`;
      case "order": s = q.rows.map((r, i) => `${q.ans[i]}. ${esc(r)}`).sort().join("<br>"); return `<p><b>Order:</b><br>${s}</p>`;
      case "pick": s = (q.need ? `any ${q.need} of: ` : "") + q.ans.join(", "); break;
      case "write": s = q.accept[0]; break;
      case "open": s = q.answer; break;
    }
    return `<p><b>Answer:</b> ${esc(s)}</p>`;
  }

  function questionHtml(test, q, ans, link) {
    const a = ans[q.n]; const v = a && a.v !== undefined ? a.v : a; const locked = answered(q, a);
    const id = `ks2q-${q.n}`; const n = esc(q.n);
    let body = "";
    const check = locked ? "" : `<button type="button" class="ks2-check" data-n="${n}">Check answer</button>`;
    switch (q.type) {
      case "mcq":
        body = `<div class="ks2-opts">${q.opts.map((o, i) => `<button type="button" class="ks2-opt ${v === i ? "sel" : ""} ${locked ? (i === q.ans ? "right" : v === i ? "wrong" : "") : ""}" data-n="${n}" data-i="${i}" ${locked ? "disabled" : ""}><b>${LETTERS[i]}</b> ${link(o)}</button>`).join("")}</div>`; break;
      case "multi": {
        const sel = (a && a.v) || [];
        body = `<p class="ks2-hint">Tick ${q.ans.length}.</p><div class="ks2-opts">${q.opts.map((o, i) => `<button type="button" class="ks2-opt ks2-multi ${sel.includes(i) ? "sel" : ""} ${locked ? (q.ans.includes(i) ? "right" : sel.includes(i) ? "wrong" : "") : ""}" data-n="${n}" data-i="${i}" ${locked ? "disabled" : ""}><b>${LETTERS[i]}</b> ${link(o)}</button>`).join("")}</div>${check}`; break;
      }
      case "tf": {
        const sel = (a && a.v) || [];
        body = `<table class="ks2-table"><thead><tr><th></th>${q.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${q.rows.map((r, ri) => `<tr><td>${link(r)}</td>${q.cols.map((_, ci) => `<td><button type="button" class="ks2-tick ${sel[ri] === ci ? "sel" : ""} ${locked ? (q.ans[ri] === ci ? "right" : sel[ri] === ci ? "wrong" : "") : ""}" data-n="${n}" data-r="${ri}" data-c="${ci}" ${locked ? "disabled" : ""} aria-label="${esc(q.cols[ci])}">✓</button></td>`).join("")}</tr>`).join("")}</tbody></table>${check}`; break;
      }
      case "match": case "choose": case "order": {
        const sel = (a && a.v) || [];
        const choicesFor = ri => q.type === "choose" ? q.choices[ri] : q.type === "order" ? q.rows.map((_, i) => String(i + 1)) : q.choices;
        body = `<div class="ks2-rows">${q.rows.map((r, ri) => `<label class="ks2-row ${locked ? (rowRight(q, sel, ri) ? "right" : "wrong") : ""}"><span>${link(r)}</span><select data-n="${n}" data-r="${ri}" ${locked ? "disabled" : ""}><option value="">—</option>${choicesFor(ri).map(c => `<option ${String(sel[ri]) === String(c) ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`).join("")}</div>${check}`; break;
      }
      case "fill": {
        const sel = (a && a.v) || [];
        body = `<div class="ks2-rows">${q.rows.map((r, ri) => `<label class="ks2-row ${locked ? (rowRight(q, sel, ri) ? "right" : "wrong") : ""}"><span>${link(r)}</span><input class="ks2-in" data-n="${n}" data-r="${ri}" value="${esc(sel[ri] || "")}" autocomplete="off" autocapitalize="off" spellcheck="false" ${locked ? "disabled" : ""}></label>`).join("")}</div>${check}`; break;
      }
      case "pick": {
        const sel = (a && a.v) || []; const want = new Set(q.ans.map(bare));
        body = `<p class="ks2-hint">Tap the word(s) to choose them.</p><p class="ks2-pick">${tokens(q.text).map((w, i) => `<button type="button" class="ks2-w ${sel.includes(i) ? "sel" : ""} ${locked ? (want.has(bare(w)) ? "right" : sel.includes(i) ? "wrong" : "") : ""}" data-n="${n}" data-i="${i}" ${locked ? "disabled" : ""}>${esc(w)}</button>`).join(" ")}</p>${check}`; break;
      }
      case "write": {
        const val = a && a.v != null ? a.v : q.text || "";
        body = `${q.text ? `<p class="ks2-hint">Edit the sentence: add or change the punctuation.</p>` : `<p class="ks2-hint">Write your answer. Remember to punctuate it correctly.</p>`}<textarea class="ks2-write" data-n="${n}" rows="2" spellcheck="false" ${locked ? "disabled" : ""}>${esc(val)}</textarea>${check}`; break;
      }
      case "open": {
        const val = (a && a.text) || ""; const shown = a && a.shown;
        const marks = q.marks || 1;
        body = `<textarea class="ks2-open" data-n="${n}" rows="${marks > 1 ? 4 : 2}" ${a && a.self != null ? "disabled" : ""}>${esc(val)}</textarea>
          ${shown ? (a.self == null ? `<div class="ks2-model"><p><b>Model answer:</b> ${esc(q.answer)}</p><p>${esc(q.explain)}</p><p class="ks2-zh">${esc(q.zh)}</p><p class="ks2-hint">Compare your answer and give yourself a mark:</p><div class="ks2-self">${Array.from({length: marks + 1}, (_, m) => `<button type="button" data-self="${m}" data-n="${n}">${m} / ${marks}</button>`).join("")}</div></div>` : "") : `<button type="button" class="ks2-show" data-n="${n}">Show model answer</button>`}`; break;
      }
    }
    return `<article class="ks2-q ${locked ? "done" : ""}" id="${id}"><div class="q-number">${n}</div><div><p class="ks2-stem">${link(q.q)} <span class="ks2-marks">${q.marks || 1} mark${(q.marks || 1) > 1 ? "s" : ""}</span></p>${body}${feedback(q, a)}</div></article>`;
  }

  // ---- test view ----
  function view(app, resetButton) {
    const t = current(); if (!t) return false;
    resetButton.hidden = false;
    document.title = `KS2 SATs ${t.year} ${isReading(t) ? "Reading" : "Grammar & Punctuation"}`;
    const ans = load(stateKey(t.id));
    const qs = t.questions; const done = qs.filter(q => answered(q, ans[q.n])).length;
    const got = qs.reduce((s, q) => s + score(q, ans[q.n]), 0);
    const total = totalMarks(t);
    const hero = `<section class="exam-hero ks2-hero"><a class="back-link" href="#${isReading(t) ? "ks2-reading" : "ks2-spag"}">← Practice board</a>
      <p class="eyebrow">KS2 SATs · ${t.year}</p><h1>${isReading(t) ? "English Reading" : "Grammar &amp; Punctuation"}</h1>
      <p>${isReading(t) ? "Read each text in the official reading booklet (links below), then answer the questions. Tap underlined words to hear them and see the meaning." : "Paper 1: questions. Answer each question, then check it. Punctuation and capital letters must be exactly right."}</p>
      <div class="exam-progress"><strong>${got} / ${total}</strong><span>marks · ${done} / ${qs.length} questions answered</span><div class="progress"><span style="width:${Math.round(done / qs.length * 100)}%"></span></div></div>
      <p class="ks2-links">${isReading(t) ? `${t.links.doc ? `<a href="${t.links.doc}" target="_blank" rel="noopener">Reading texts (Google Doc)</a> · ` : ""}<a href="${t.links.booklet}" target="_blank" rel="noopener">Reading booklet (PDF)</a> · ${t.links.booklet2 ? `<a href="${t.links.booklet2}" target="_blank" rel="noopener">Reading booklet part 2 (PDF)</a> · ` : ""}<a href="${t.links.answers}" target="_blank" rel="noopener">Answer booklet</a> · <a href="${t.links.marks}" target="_blank" rel="noopener">Mark scheme</a>` : `<a href="${t.links.paper}" target="_blank" rel="noopener">Question paper (PDF)</a> · <a href="${t.links.marks}" target="_blank" rel="noopener">Mark scheme</a>`}</p></section>`;
    let body;
    if (isReading(t)) {
      const nav = `<nav class="part-nav">${t.texts.map((x, i) => `<a href="#ks2-${x.id}">Text ${i + 1}: ${esc(x.title)}</a>`).join("")}</nav>`;
      body = nav + t.texts.map((x, i) => {
        const link = vocabLinker(x);
        const tq = qs.filter(q => q.t === x.id);
        const tDone = tq.filter(q => answered(q, ans[q.n])).length;
        return `<section class="part-card" id="ks2-${x.id}"><div class="part-heading"><div><p class="eyebrow">Text ${i + 1} · ${esc(x.genre)}</p><h2>${esc(x.title)}</h2></div><span class="part-status ${tDone === tq.length ? "done" : ""}">${tDone} / ${tq.length}</span></div>
          <div class="practice-grid ks2-grid"><aside class="ks2-side">
            <a class="ks2-booklet" href="${x.booklet || t.links.booklet}#page=${String(x.pages).split(/[–-]/)[0]}" target="_blank" rel="noopener">📖 Read “${esc(x.title)}” — booklet pages ${esc(x.pages)}</a>
            ${x.doc ? `<a class="ks2-booklet" href="${x.doc}" target="_blank" rel="noopener">📄 Read “${esc(x.title)}” as text (Google Doc)</a>` : ""}
            <h3>Key vocabulary</h3><p class="ks2-hint">Tap 🔊 to hear the word.</p>
            <div class="ks2-vocab">${x.vocab.map(v => `<div><strong><button type="button" class="ks2-say" data-say="${esc(v[0])}" aria-label="Play ${esc(v[0])}">🔊</button> ${esc(v[0])}</strong><span class="ks2-pos">${esc(v[1])}</span><span>${esc(v[2])}</span><span class="ks2-zhw">${esc(v[3])}</span></div>`).join("")}</div>
          </aside><div class="ks2-questions">${tq.map(q => questionHtml(t, q, ans, link)).join("")}</div></div></section>`;
      }).join("");
    } else {
      body = `<section class="part-card"><div class="ks2-questions ks2-single">${qs.map(q => questionHtml(t, q, ans, esc)).join("")}</div></section>`;
    }
    const ogl = (v) => `licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/${v}/" target="_blank" rel="noopener">Open Government Licence v${v}.0</a>.`;
    const third = isReading(t) ? " Reading texts are third-party copyright and are available in the official booklet." : "";
    let credit;
    if (t.lic === "qca" || t.lic === "qcda") {
      const org = t.lic === "qca" ? "Qualifications and Curriculum Authority" : "Qualifications and Curriculum Development Agency";
      credit = `Contains material from the ${t.year} national curriculum tests, © ${org} ${t.year}, reproduced for educational purposes with acknowledgement.${third}`;
    } else {
      const lic = t.year >= 2015 ? ogl(3)
        : t.year === 2014 ? ogl(2)
        : t.lic === "ogl" ? ogl(1)
        : `© Crown copyright (Queen’s Printer and Controller of HMSO ${t.year}), reproduced for non-commercial educational use as the test materials permit.`;
      credit = `Contains material developed by the Standards and Testing Agency for ${t.year} national curriculum assessments, ${lic}${third}`;
    }
    app.innerHTML = hero + body + `<p class="ks2-credit">${credit}</p>`;
    return true;
  }

  // ---- events ----
  const rerender = (n) => { const y = scrollY; window.dispatchEvent(new HashChangeEvent("hashchange")); scrollTo(0, y); };
  const getAns = t => load(stateKey(t.id));
  const setAns = (t, n, val) => { const all = getAns(t); all[n] = val; save(stateKey(t.id), all); };
  const findQ = (t, n) => t.questions.find(q => q.n === n);

  document.addEventListener("click", ev => {
    const t = current(); if (!t) return;
    const say = ev.target.closest(".ks2-say"); if (say) { ev.stopImmediatePropagation(); speak(say.dataset.say); return; }
    const lk = ev.target.closest(".ks2-lk");
    if (lk) {
      ev.stopImmediatePropagation();
      const x = t.texts.find(z => z.id === lk.dataset.t); const v = x && x.vocab[+lk.dataset.i]; if (!v) return;
      speak(v[0]);
      const card = document.querySelector("#wordCard");
      card.innerHTML = `<div class="wc-head"><strong>${esc(v[0])}</strong><button type="button" class="wc-say ks2-say" data-say="${esc(v[0])}" aria-label="Play again">🔊</button></div><span class="wc-pos">${esc(v[1])}</span><p class="wc-def">${esc(v[2])}</p><p class="wc-zh">${esc(v[3])}</p>`;
      card.hidden = false; card.dataset.y = scrollY;
      const r = lk.getBoundingClientRect(); const w = card.offsetWidth || 280, h = card.offsetHeight || 170;
      card.style.left = `${Math.min(innerWidth - w - 12, Math.max(12, r.left))}px`;
      card.style.top = `${r.bottom + 8 + h > innerHeight ? Math.max(76, r.top - h - 8) : r.bottom + 8}px`;
      return;
    }
    const el = ev.target.closest("[data-n]"); if (!el || el.disabled) return;
    const q = findQ(t, el.dataset.n); if (!q) return;
    const a = getAns(t)[q.n] || {};
    if (el.classList.contains("ks2-opt") && q.type === "mcq") { setAns(t, q.n, {v: +el.dataset.i}); rerender(); return; }
    if (el.classList.contains("ks2-opt") && q.type === "multi") { const s = new Set(a.v || []); const i = +el.dataset.i; s.has(i) ? s.delete(i) : s.add(i); setAns(t, q.n, {v: [...s]}); rerender(); return; }
    if (el.classList.contains("ks2-tick")) { const v = [...(a.v || [])]; v[+el.dataset.r] = +el.dataset.c; setAns(t, q.n, {v}); rerender(); return; }
    if (el.classList.contains("ks2-w")) { const s = new Set(a.v || []); const i = +el.dataset.i; s.has(i) ? s.delete(i) : s.add(i); setAns(t, q.n, {v: [...s].sort((x, y) => x - y)}); rerender(); return; }
    if (el.classList.contains("ks2-check")) {
      if (q.type === "write") { const ta = document.querySelector(`.ks2-write[data-n="${q.n}"]`); a.v = ta ? ta.value : ""; }
      if (q.type === "fill") { a.v = [...document.querySelectorAll(`.ks2-in[data-n="${q.n}"]`)].map(i => i.value.trim()); }
      if (q.type === "multi" && (a.v || []).length !== q.ans.length && !confirm(`This question asks you to tick ${q.ans.length}. Check anyway?`)) return;
      a.checked = true; setAns(t, q.n, a); rerender(); return;
    }
    if (el.classList.contains("ks2-show")) { const ta = document.querySelector(`.ks2-open[data-n="${q.n}"]`); setAns(t, q.n, {text: ta ? ta.value : "", shown: true}); rerender(); return; }
    if (el.dataset.self != null) { a.self = +el.dataset.self; setAns(t, q.n, a); rerender(); return; }
  });
  document.addEventListener("change", ev => {
    const t = current(); if (!t) return;
    const sel = ev.target.closest("select[data-n]");
    if (sel) { const q = findQ(t, sel.dataset.n); const a = getAns(t)[q.n] || {}; const v = [...(a.v || [])]; v[+sel.dataset.r] = q.type === "order" ? (sel.value ? +sel.value : "") : sel.value; setAns(t, q.n, {v}); return; }
    const inp = ev.target.closest(".ks2-in[data-n], .ks2-write[data-n], .ks2-open[data-n]");
    if (inp) {
      const q = findQ(t, inp.dataset.n); const a = getAns(t)[q.n] || {};
      if (q.type === "fill") a.v = [...document.querySelectorAll(`.ks2-in[data-n="${q.n}"]`)].map(i => i.value.trim());
      else if (q.type === "write") a.v = inp.value; else a.text = inp.value;
      setAns(t, q.n, a);
    }
  });

  window.KS2 = {
    handles: hash => /^#ks2\//.test(hash),
    view, boardHtml,
    current,
    reset: () => { const t = current(); if (t && confirm(`Reset all answers for KS2 ${t.year} ${isReading(t) ? "Reading" : "Grammar & Punctuation"}?`)) { localStorage.removeItem(stateKey(t.id)); rerender(); } }
  };
})();
