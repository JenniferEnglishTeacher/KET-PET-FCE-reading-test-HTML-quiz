(() => {
  const exams = window.READING_EXAMS || [];
  const listeningTests = window.LISTENING_TESTS || [];
  const dict = window.READING_GLOSSARY || {};
  const fceHtml = window.FCE_PAGE_HTML || {};
  const fceLex = window.FCE_LEXICON || {};
  const fcePhr = window.FCE_PHRASES || {};
  const pageKey = img => String(img || "").split("/").pop().replace(/\.\w+$/, "");
  const fceEntry = id => {
    const [type, key, idx] = String(id).split("|");
    if (type === "p") { const e = fcePhr[key]; return e ? {word:key, pos:e[0], def:e[1], zh:e[2], phrase:true} : null; }
    const senses = fceLex[key]; if (!senses) return null;
    const e = senses[+idx || 0] || senses[0];
    return {word:key, pos:e[0], def:e[1], zh:e[2]};
  };
  let voice = null;
  const pickVoice = () => { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; };
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  const speak = text => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = voice ? voice.lang : "en-GB"; if (voice) u.voice = voice; u.rate = 0.85;
    speechSynthesis.speak(u);
  };
  const app = document.querySelector("#app");
  const resetButton = document.querySelector("#resetCurrent");
  const wordCard = document.querySelector("#wordCard");
  const functionWords = new Set("the which across along because through a an and or but if so to of in on at for from with by as is are was were be been being have has had do does did will would can could should may might must this that these those it its they them their we our you your he she his her i me my who whom what when where why how not no very more most some any each every all other another than then there here also only just into over under after before during while about between without within".split(" "));

  const stateKey = id => `reading-lab:${id}:answers`;
  const wordsKey = id => `reading-lab:${id}:words`;
  const load = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const base = word => {
    const w = word.toLowerCase().replace(/[^a-z-]/g, "");
    const tries = [w, w.replace(/ies$/, "y"), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/ed$/, ""), w.replace(/ed$/, "e"), w.replace(/es$/, ""), w.replace(/s$/, "")];
    return tries.find(x => dict[x]) || null;
  };
  const clickable = text => esc(text).replace(/\b[A-Za-z][A-Za-z'-]{2,}\b/g, raw => {
    const key = base(raw);
    return key && !functionWords.has(key) ? `<button class="lookup" data-word="${key}" type="button">${raw}</button>` : raw;
  }).replace(/\n{2,}/g, "<br><br>").replace(/\n/g, " ");
  const accepted = answer => Array.isArray(answer) ? answer.map(String) : [String(answer)];
  const isCorrect = (given, answer) => accepted(answer).some(x => x.toLowerCase() === String(given).trim().toLowerCase());
  const currentExam = () => exams.find(e => `#exam/${e.id}` === location.hash);
  const currentListening = () => listeningTests.find(e => `#listening/${e.id}` === location.hash);
  const LISTENING_LEVELS = {KET: "A2 Key", PET: "B1 Preliminary", FCE: "B2 First"};
  const levelName = test => LISTENING_LEVELS[test.level || "FCE"] || "B2 First";
  // Levels whose reading tests are clean text answered in place (FCE Practice Tests engine).
  const textLevel = exam => !!exam && (exam.level === "FCE" || exam.level === "GEPT");
  const PILL = {FCE: "B2 First", PET: "B1 Preliminary", GEPT: "GEPT 初級 A2"};

  function board() {
    resetButton.hidden = true;
    document.title = "Cambridge Reading & Listening Practice Board";
    const cards = (level, series = null) => exams.filter(e => e.level === level && (series ? e.series === series : !e.series)).map(e => {
      const answers = load(stateKey(e.id));
      const done = Object.keys(answers).length;
      return `<a class="exam-card ${level.toLowerCase()}" href="#exam/${e.id}">
        <div class="level-pill">${PILL[level] || level}</div>
        <h3>${esc(e.shortTitle)}</h3><p>${e.parts.length} parts · ${e.questionCount} questions</p>
        <div class="progress"><span style="width:${Math.round(done/e.questionCount*100)}%"></span></div>
        <small>${done} / ${e.questionCount} answered</small><span class="card-arrow">Start →</span>
      </a>`;
    }).join("");
    const listeningCards = level => listeningTests.filter(test => (test.level || "FCE") === level).map(test => {
      const answers = load(stateKey(test.id));
      const done = Object.keys(answers).length;
      return `<a class="exam-card listening-card lv-${(test.level || "FCE").toLowerCase()}" href="#listening/${test.id}">
        <div class="level-pill">${levelName(test)} Listening</div>
        <h3>${esc(test.shortTitle)}</h3><p>${test.parts.length} parts · ${test.questionCount} questions</p>
        <div class="progress"><span style="width:${Math.round(done/test.questionCount*100)}%"></span></div>
        <small>${done} / ${test.questionCount} answered</small><span class="card-arrow">Start →</span>
      </a>`;
    }).join("");
    app.innerHTML = `<section class="board-hero"><p class="eyebrow">Cambridge exam practice</p><h1>Reading & Listening Practice Board</h1><p>Choose a test, answer online, and collect useful vocabulary as you practise.</p></section>
      <section class="board-section" id="pet-reading"><div><p class="eyebrow">B1 level</p><h2>PET Reading Tests</h2></div><div class="card-grid">${cards("PET")}</div></section>
      <section class="board-section" id="fce-reading"><div><p class="eyebrow">B2 level</p><h2>FCE Reading Tests</h2></div><div class="board-groups">
        <div class="card-group"><h3>FCE Practice Tests 1-4</h3><div class="card-grid">${cards("FCE")}</div></div>
        <div class="card-group"><h3>Cambridge English First for Schools 3</h3><div class="card-grid">${cards("FCE", "Book 3")}</div></div>
      </div></section>
      <section class="board-section" id="gept-reading"><div><p class="eyebrow">A2 level · 全民英檢</p><h2>GEPT Basic Reading 初級閱讀</h2></div><div class="board-groups">
        <div class="card-group"><h3>全民英檢初級完全攻略本 模擬測驗 1-5</h3><div class="card-grid">${cards("GEPT")}</div></div>
      </div></section>
      <section class="board-section listening-section" id="ket-listening"><div><p class="eyebrow">A2 level</p><h2>KET Listening Tests</h2></div><div class="card-grid">${listeningCards("KET")}</div></section>
      <section class="board-section listening-section" id="pet-listening"><div><p class="eyebrow">B1 level</p><h2>PET Listening Tests</h2></div><div class="card-grid">${listeningCards("PET")}</div></section>
      <section class="board-section listening-section" id="fce-listening"><div><p class="eyebrow">B2 level</p><h2>FCE Listening Tests</h2></div><div class="card-grid">${listeningCards("FCE")}</div></section>
      ${window.KS2 ? window.KS2.boardHtml() : ""}`;
  }

  // ---- Two-column reading layout (same idea as the listening tests):   ----
  // ---- left = clean passage text, right = questions and options.       ----
  // Single-question parts show the answer the moment an option is chosen.
  // Multiple matching and gapped-text parts (one shared set of options)
  // wait until every question in the section has an answer.
  const noteFor = (examId, n) => ((window.READING_NOTES || {})[examId] || {})[n];
  const answerFor = (p, n) => p.answers[n - p.range[0]];
  const hasText = p => p.pages.every(pg => fceHtml[pageKey(pg.image)]);
  const partModels = {};

  function partModel(exam, p) {
    const key = `${exam.id}/${p.id}`;
    if (partModels[key]) return partModels[key];
    const box = document.createElement("div");
    box.innerHTML = p.pages.map(pg => fceHtml[pageKey(pg.image)]).join("\n");
    const instructions = [];
    box.querySelectorAll(".tx-part").forEach(h => {
      let next = h.nextElementSibling;
      while (next && next.tagName === "P" && !next.className) { instructions.push(next.innerHTML); const gone = next; next = next.nextElementSibling; gone.remove(); }
      h.remove();
    });
    const numsOf = q => (q.querySelector(".tx-num")?.textContent || "").split(/[^\d]+/).filter(Boolean).map(Number);
    const promptOf = q => { const c = q.cloneNode(true); c.querySelector(".tx-num")?.remove(); return c.innerHTML.trim(); };
    const optOf = el => { const c = el.cloneNode(true); const b = c.querySelector("b"); const L = (b?.textContent || "").trim().charAt(0).toUpperCase(); b?.remove(); return [L, c.innerHTML.trim()]; };
    const labels = {};
    box.querySelectorAll(".tx-sub").forEach(sub => { if (/^\d+$/.test(sub.textContent.trim())) { sub.classList.add("tx-textno"); sub.textContent = `Text ${sub.textContent.trim()}`; } });
    box.querySelectorAll(".tx-sub").forEach(sub => {
      const m = sub.textContent.trim().match(/^([A-H])[\s.)]+(.+)$/);
      if (m && (p.labels || []).includes(m[1])) labels[m[1]] = m[2].trim();
    });
    const qs = []; let shared = null, heading = "";
    box.querySelectorAll(".tx-list").forEach(list => {
      const qEls = [...list.querySelectorAll(".tx-q")], oEls = [...list.querySelectorAll(".tx-opt")];
      if (qEls.length && oEls.length) {
        qEls.forEach(q => {
          const opts = []; let s = q.nextElementSibling;
          while (s && s.classList.contains("tx-opt")) { opts.push(optOf(s)); s = s.nextElementSibling; }
          numsOf(q).forEach(n => qs.push({n, prompt: promptOf(q), options: opts}));
        });
      } else if (oEls.length) {
        shared = oEls.map(optOf);
      } else if (qEls.length) {
        const prev = list.previousElementSibling;
        if (prev && prev.classList.contains("tx-sub") && !/^[A-H][\s.)]/.test(prev.textContent.trim())) { heading = prev.innerHTML; prev.remove(); }
        const inner = list.querySelector(".tx-sub");
        if (!heading && inner && !/^[A-H][\s.)]/.test(inner.textContent.trim())) heading = inner.innerHTML;
        qEls.forEach(q => numsOf(q).forEach(n => qs.push({n, prompt: promptOf(q), match: true})));
      }
      list.remove();
    });
    if (!qs.length) [...box.querySelectorAll(".gap-box")].forEach(g => { const n = parseInt(g.textContent, 10); if (n) qs.push({n, prompt: "", gap: true}); });
    const inRange = qs.filter(q => q.n >= p.range[0] && q.n <= p.range[1]).sort((a, b) => a.n - b.n);
    const kind = shared ? "gapped" : inRange.some(q => q.match) ? "matching" : p.mode === "text" ? "text" : "choice";
    const letters = kind === "gapped" ? shared.map(o => o[0]) : kind === "matching" ? (p.labels || []).filter(l => labels[l]) : [];
    const gapNums = new Set([...box.querySelectorAll(".gap-box")].map(g => parseInt(g.textContent, 10)));
    return partModels[key] = {gapNums, instructions, heading, passage: box.innerHTML, qs: inRange, shared, labels, letters, kind, deferred: kind === "gapped" || kind === "matching"};
  }

  function explainHtml(exam, p, n, saved) {
    const ans = answerFor(p, n);
    const ok = isCorrect(saved, ans);
    const note = noteFor(exam.id, n) || {};
    return `<div class="tx-explain ${ok ? "ok" : "no"}"><p class="verdict">${ok ? "✓ 答對了" : "✗ 答錯了"} · 正解 <strong>${esc(accepted(ans).join(" / "))}</strong></p>
      ${note.ev ? `<p class="evidence"><span>原文線索</span>“${esc(note.ev)}”</p>` : ""}
      ${note.why ? `<p class="why-en">${esc(note.why)}</p>` : ""}
      ${note.zh ? `<p class="why-zh">${esc(note.zh)}</p>` : ""}</div>`;
  }

  function readingPartHtml(exam, p, answers) {
    const m = partModel(exam, p);
    const nums = m.qs.map(q => q.n);
    const got = n => String(answers[n] ?? "");
    const tried = nums.filter(n => got(n) !== "");
    const done = nums.length > 0 && tried.length === nums.length;
    const shown = n => got(n) !== "" && (!m.deferred || done);
    const right = n => isCorrect(got(n), answerFor(p, n));
    const scoredShown = nums.filter(n => shown(n) && right(n)).length;
    const status = m.deferred
      ? (done ? `${scoredShown} / ${nums.length} 答對` : `已作答 ${tried.length} / ${nums.length}`)
      : (tried.length ? `${scoredShown} / ${tried.length} 答對` : "尚未作答");

    const passage = m.passage.replace(/<span class="gap-box">(\d+)<\/span>/g, (all, num) => {
      const n = +num, s = got(n);
      const cls = !s ? "" : shown(n) ? (right(n) ? " is-answer" : " is-wrong") : " filled";
      const box = `<span class="gap-box${cls}" role="button" tabindex="0" data-gap-jump="${n}" title="Go to question ${n}">${n}${s ? ` → ${esc(s)}` : ""}</span>`;
      // Gapped text: put the chosen sentence into the gap so students can read it in context.
      const sent = s && m.kind === "gapped" ? (m.shared.find(([L]) => L === s) || [])[1] : "";
      return sent ? `<span class="gap-filled${cls}">${box} <span class="gap-sent">${sent}</span></span>` : box;
    });

    const mark = (isAns, chosen) => isAns ? ` <span class="tx-mark">✓</span>` : chosen ? ` <span class="tx-mark">✗</span>` : "";
    const used = L => nums.filter(n => got(n) === L);
    let sharedBox = "";
    if (m.kind === "gapped") sharedBox = `<div class="rd-shared"><p class="rd-shared-title">Sentences A–${m.letters[m.letters.length - 1]}</p>${m.shared.map(([L, html]) => {
      const u = used(L);
      return `<p class="rd-sentence${u.length ? " used" : ""}"><b>${L}</b> <span>${html}</span>${u.length ? `<small>用於 ${u.join(", ")}</small>` : ""}</p>`;
    }).join("")}</div>`;
    if (m.kind === "matching") sharedBox = `<div class="rd-shared rd-legend"><p class="rd-shared-title">Options</p>${m.letters.map(L => `<p><b>${L}</b> ${esc(m.labels[L])}</p>`).join("")}</div>`;

    const questions = m.qs.map(q => {
      const n = q.n, saved = got(n), rv = shown(n), ans = accepted(answerFor(p, n));
      let control;
      if (m.kind === "text") {
        control = `<input class="gap-input rd-gap" data-q="${n}" value="${esc(saved)}" aria-label="Answer ${n}" autocomplete="off" placeholder="Type one word, then Enter">`;
      } else if (m.kind === "choice") {
        const short = q.options.every(([, html]) => html.replace(/<[^>]+>/g, "").trim().length <= 22);
        control = `<div class="rd-options${short ? " short" : ""}">${q.options.map(([L, html]) => {
          const chosen = saved === L, isAns = rv && ans.includes(L);
          const cls = ["rd-opt", chosen ? "chosen" : "", isAns ? "is-answer" : "", rv && chosen && !isAns ? "is-wrong" : ""].filter(Boolean).join(" ");
          return `<div class="${cls}" role="button" tabindex="0" data-q="${n}" data-value="${L}"><b class="rd-letter">${L}</b><span>${html}${rv ? mark(isAns, chosen) : ""}</span></div>`;
        }).join("")}</div>`;
      } else {
        control = `<div class="rd-chips">${m.letters.map(L => {
          const chosen = saved === L, isAns = rv && ans.includes(L);
          const cls = ["rd-chip", chosen ? "chosen" : "", isAns ? "is-answer" : "", rv && chosen && !isAns ? "is-wrong" : ""].filter(Boolean).join(" ");
          return `<span class="${cls}" role="button" tabindex="0" data-q="${n}" data-value="${L}" title="${m.kind === "matching" ? esc(m.labels[L]) : ""}">${L}</span>`;
        }).join("")}</div>`;
      }
      const prompt = q.prompt ? `<p class="q-prompt">${q.prompt}</p>` : q.gap || m.gapNums.has(n) ? `<p class="q-prompt rd-gapname">Gap ${n}</p>` : m.kind === "choice" ? `<p class="q-prompt rd-gapname">Text ${n}</p>` : "";
      return `<div class="question listen-question rd-question" id="q-${n}"><div class="q-line"><span class="q-number">${n}</span><div>${prompt}${control}${rv ? explainHtml(exam, p, n, saved) : ""}</div></div></div>`;
    }).join("");

    const footer = m.deferred
      ? (done ? `<p class="rd-done">✓ 本大題已全部作答：答對 ${scoredShown} / ${nums.length}。答案與解析已顯示在每一題下方。</p>`
              : `<p class="rd-wait">本大題要全部作答完 (${tried.length} / ${nums.length}) 才會顯示答案。答案可以隨時更改。</p>`)
      : "";
    const instructions = m.instructions.length ? `<p class="listening-instructions rd-instructions">${m.instructions.join(" ")}</p>` : "";
    return `<section class="part-card listening-part reading-2col" id="${p.id}" data-part="${p.id}">
      <div class="part-heading"><div><p class="eyebrow">Questions ${p.range[0]}–${p.range[1]}</p><h2>${esc(p.title)}</h2></div><span class="part-status ${done ? "done" : ""}">${status}</span></div>
      ${instructions}
      <div class="practice-grid rd-grid">
        <div class="source-column"><section class="audio-script-source rd-source"><div class="audio-script-heading"><div><p class="eyebrow">Reading passage</p><h3>${esc(p.title.replace(/^Part \d+:\s*/, ""))}</h3></div><span>Tap an underlined word or phrase to hear it and see its meaning</span></div>
          <div class="rd-text text-page" data-scroll="${p.id}">${passage}</div></section></div>
        <div class="answer-column rd-answers"><div class="answer-panel listening-answers"><h3>${m.deferred ? (m.kind === "gapped" ? "Choose the sentence for each gap" : "Choose the best option") : "Your answers"}</h3>${m.heading ? `<p class="rd-heading">${m.heading}</p>` : ""}${sharedBox}${questions}${footer}</div></div>
      </div></section>`;
  }

  function recordAnswer(exam, n, value) {
    const answers = load(stateKey(exam.id));
    if (value === "") delete answers[n]; else answers[n] = value;
    save(stateKey(exam.id), answers);
    const scrolls = {};
    document.querySelectorAll(".rd-text[data-scroll]").forEach(el => scrolls[el.dataset.scroll] = el.scrollTop);
    const keep = scrollY;
    examView(exam);
    document.querySelectorAll(".rd-text[data-scroll]").forEach(el => { if (scrolls[el.dataset.scroll]) el.scrollTop = scrolls[el.dataset.scroll]; });
    scrollTo({top: keep});
  }

  function examView(exam) {
    resetButton.hidden = false;
    document.title = `${exam.shortTitle} · Reading Lab`;
    const answers = load(stateKey(exam.id));
    const reviewed = load(wordsKey(exam.id));
    const answered = Object.keys(answers).length;
    const parts = exam.parts.map(p => {
      const questions = [];
      for (let n = p.range[0]; n <= p.range[1]; n++) {
        const saved = answers[n] ?? "";
        const answer = p.answers[n - p.range[0]];
        const control = p.mode === "text"
          ? `<input class="gap-input" data-q="${n}" value="${esc(saved)}" aria-label="Answer ${n}" autocomplete="off">`
          : `<div class="choice-row">${p.labels.map(label => `<button type="button" class="choice ${saved===label?"selected":""}" data-q="${n}" data-value="${label}">${label}</button>`).join("")}</div>`;
        const feedback = saved ? feedbackHtml(saved, answer, p.explanation) : "";
        questions.push(`<div class="question" id="q-${n}"><span class="q-number">${n}</span>${control}<div class="feedback">${feedback}</div></div>`);
      }
      const partDone = Object.keys(answers).filter(n => +n >= p.range[0] && +n <= p.range[1]).length === p.range[1]-p.range[0]+1;
      // Every part with a clean text version uses the two-column layout.
      if (hasText(p)) return readingPartHtml(exam, p, answers);
      const pages = p.pages.map((pg, idx) => `<figure class="source-page"><a href="${pg.image}" target="_blank" title="Open full-size source page"><img src="${pg.image}" alt="${esc(exam.shortTitle)} ${esc(p.title)} source page ${idx+1}" loading="lazy"></a><details><summary>Clickable text transcript</summary><div class="transcript">${clickable(pg.transcript)}</div></details></figure>`).join("");
      const status = partDone ? "Completed" : "In progress";
      return `<section class="part-card" id="${p.id}"><div class="part-heading"><div><p class="eyebrow">Questions ${p.range[0]}–${p.range[1]}</p><h2>${esc(p.title)}</h2></div><span class="part-status ${partDone?"done":""}">${status}</span></div>
        <div class="practice-grid"><div class="source-column">${pages}</div><div class="answer-column"><div class="answer-panel"><h3>Your answers</h3>${questions.join("")}</div>
        <div class="translation-note ${partDone?"revealed":""}">${partDone ? "✓ Part completed. The supplied source has no verified Traditional Chinese passage translation, so no full translation is shown." : "Finish every question in this part to unlock the translation area."}</div></div></div></section>`;
    }).join("");
    app.innerHTML = `<section class="exam-hero"><a href="#board" class="back-link">← Practice board</a><p class="eyebrow">${esc(exam.level)} reading practice</p><h1>${esc(exam.title)}</h1><p>${esc(exam.sourceNote)}</p><div class="exam-progress"><strong>${answered} / ${exam.questionCount}</strong><span>answered</span><div class="progress"><span style="width:${Math.round(answered/exam.questionCount*100)}%"></span></div></div></section>
      <nav class="part-nav" aria-label="Test parts">${exam.parts.map(p=>`<a href="#${p.id}">${p.title.replace(/^Part \d+: /, "")}</a>`).join("")}</nav>
      ${parts}<section class="review-card"><div><p class="eyebrow">Personal word bank</p><h2>Words you looked up</h2></div><div id="reviewList">${reviewHtml(reviewed)}</div></section>`;
  }

  function listeningView(test) {
    resetButton.hidden = false;
    document.title = `${test.shortTitle} · Cambridge Lab`;
    const answers = load(stateKey(test.id));
    const reviewed = load(wordsKey(test.id));
    const answered = Object.keys(answers).length;
    const parts = test.parts.map(part => {
      const partDone = part.questions.every(q => String(answers[q.number] ?? "").trim());
      const sharedOptions = part.sharedOptions ? `<div class="shared-options">${Object.entries(part.sharedOptions).map(([label, value]) => `<p><strong>${label}</strong> ${clickable(value)}</p>`).join("")}</div>` : "";
      const questions = part.questions.map(q => {
        const saved = answers[q.number] ?? "";
        const control = part.mode === "text"
          ? `<input class="gap-input listening-gap" data-q="${q.number}" value="${esc(saved)}" aria-label="Answer ${q.number}" autocomplete="off" placeholder="Type, then press Enter">`
          : `<div class="listening-options">${Object.entries(q.options).map(([label, value]) => `<div class="listening-option"><button type="button" class="choice listening-choice ${saved===label?"selected":""}" data-q="${q.number}" data-value="${label}" aria-label="Question ${q.number}, option ${label}">${label}</button><span>${clickable(value)}</span></div>`).join("")}</div>`;
        return `<div class="question listen-question" id="q-${q.number}">
          <div class="q-line"><span class="q-number">${q.number}</span><div><p class="q-prompt">${clickable(q.prompt)}</p>${q.image ? `<a class="q-image" href="${q.image}" target="_blank" title="Open the pictures full size"><img src="${q.image}" alt="Question ${q.number} pictures A, B and C" loading="lazy"></a>` : ""}${part.mode === "text" ? control : ""}</div></div>
          ${part.mode === "choice" ? control : ""}
          <a class="time-link" href="${test.videoUrl}&t=${q.timestamp}s" target="_blank" rel="noopener">Play from this question ↗</a>
          <div class="feedback">${saved ? listeningFeedbackHtml(saved, q) : ""}</div>
        </div>`;
      }).join("");
      const transcript = part.transcript && !test.preferTranscriptSource ? `<details class="listening-transcript"><summary>Complete listening script</summary><div>${part.transcript.map(line => `<p>${clickable(line)}</p>`).join("")}</div></details>` : "";
      const notes = partDone ? `<div class="study-notes revealed"><h3>Answer study notes</h3><ul>${part.studyNotes.map(note => `<li>${clickable(note)}</li>`).join("")}</ul>${transcript}<p class="rights-note">${esc(test.transcriptNote)}</p></div>` : `<div class="study-notes">Finish every question in this part to reveal the study notes${part.transcript ? " and complete script" : ""}.</div>`;
      const textSourceOptions = part.sharedOptions ? `<div class="text-source-options">${Object.entries(part.sharedOptions).map(([label, value]) => `<p><strong>${label}</strong> ${clickable(value)}</p>`).join("")}</div>` : "";
      const textSourceQuestions = part.questions.map(q => `<div class="text-source-question"><p><strong>${q.number}</strong> ${clickable(q.prompt)}</p>${part.mode === "choice" && !part.sharedOptions ? `<div>${Object.entries(q.options).map(([label, value]) => `<p><strong>${label}</strong> ${clickable(value)}</p>`).join("")}</div>` : ""}</div>`).join("");
      const textSource = `<section class="question-text-source"><h3>Complete question text</h3><p class="question-text-instructions">${clickable(part.instructions)}</p>${part.heading ? `<h4>${clickable(part.heading)}</h4>` : ""}${textSourceOptions}${textSourceQuestions}</section>`;
      const transcriptSource = part.transcript ? `<section class="audio-script-source"><div class="audio-script-heading"><div><p class="eyebrow">Teacher-supplied transcript</p><h3>Audio script</h3></div><span>Click highlighted words to look them up</span></div><div class="audio-script-text">${part.transcript.map(line => `<p>${clickable(line)}</p>`).join("")}</div><p class="rights-note">${esc(test.transcriptNote)}</p></section>` : "";
      const sourceSheet = test.preferTranscriptSource ? transcriptSource : test.preferTextSource ? textSource : part.sourceImage ? `<details class="question-source"><summary>Original question sheet</summary><a href="${part.sourceImage}" target="_blank"><img src="${part.sourceImage}" alt="${esc(part.title)} original question sheet" loading="lazy"></a></details>` : `<div class="question-source text-source"><strong>Question source</strong><p>The teacher supplied this part as complete text.</p></div>`;
      return `<section class="part-card listening-part" id="${part.id}">
        <div class="part-heading"><div><p class="eyebrow">Questions ${part.range[0]}–${part.range[1]}</p><h2>${esc(part.title)}</h2></div><span class="part-status ${partDone?"done":""}">${partDone?"Completed":"In progress"}</span></div>
        <p class="listening-instructions">${clickable(part.instructions)}</p>
        ${part.heading ? `<h3 class="listening-heading">${esc(part.heading)}</h3>` : ""}
        <div class="practice-grid"><div class="source-column">
          <div class="listening-player"><iframe src="https://www.youtube-nocookie.com/embed/${test.videoId}?start=${part.audioStart}&end=${part.audioEnd}&rel=0" title="${esc(test.shortTitle)} ${esc(part.title)} audio" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>
          <p class="source-caption">Use the player's CC button for the video's auto-generated English captions.</p>
          ${sourceSheet}
        </div><div class="answer-column"><div class="answer-panel listening-answers"><h3>Your answers</h3>${sharedOptions}${questions}</div>${notes}</div></div>
      </section>`;
    }).join("");
    app.innerHTML = `<section class="exam-hero listening-hero"><a href="#board" class="back-link">← Practice board</a><p class="eyebrow">${levelName(test)} listening practice</p><h1>${esc(test.title)}</h1><p>${esc(test.sourceNote)}</p><div class="exam-progress"><strong>${answered} / ${test.questionCount}</strong><span>answered</span><div class="progress"><span style="width:${Math.round(answered/test.questionCount*100)}%"></span></div></div></section>
      <nav class="part-nav" aria-label="Listening test parts">${test.parts.map(part => `<a href="#${part.id}">${part.title.replace(/^Part \d+: /, "")}</a>`).join("")}</nav>
      ${parts}<section class="review-card"><div><p class="eyebrow">Personal word bank</p><h2>Words you looked up</h2></div><div id="reviewList">${reviewHtml(reviewed)}</div></section>`;
  }

  function listeningFeedbackHtml(given, question) {
    const ok = isCorrect(given, question.answer);
    return `<p class="${ok?"correct":"incorrect"}">${ok?"Correct":"Try again"}. <span>Answer: ${esc(accepted(question.answer)[0])}</span></p><p>${clickable(question.evidence)}</p>`;
  }

  function feedbackHtml(given, answer, explanation) {
    const ok = isCorrect(given, answer);
    return `<p class="${ok?"correct":"incorrect"}">${ok?"Correct":"Try again"}. <span>Answer: ${esc(accepted(answer).join(" / "))}</span></p><p>${esc(explanation)}</p>`;
  }
  function reviewHtml(reviewed) {
    const keys = Object.keys(reviewed);
    if (!keys.length) return `<p class="empty-state">Click highlighted content words in a transcript to build this review list.</p>`;
    const sortKey = k => k.includes("|") ? k.split("|")[1] : k;
    const row = id => {
      const e = id.includes("|") ? fceEntry(id) : (dict[id] ? {word:id, pos:dict[id][0], zh:dict[id][1]} : null);
      if (!e) return "";
      return `<div><strong><button type="button" class="say" data-say="${esc(e.word)}" aria-label="Play ${esc(e.word)}">🔊</button> ${esc(e.word)}</strong><span>${esc(e.pos)}</span><span>${e.def ? `${esc(e.def)}<br>` : ""}${esc(e.zh)}</span><button data-remove-word="${esc(id)}" type="button" aria-label="Remove ${esc(e.word)}">×</button></div>`;
    };
    return `<div class="review-table">${keys.sort((a,b) => sortKey(a).localeCompare(sortKey(b))).map(row).join("")}</div>`;
  }

  function render() {
    const listening = currentListening();
    const exam = currentExam();
    const ks2 = !listening && !exam && window.KS2 && window.KS2.handles(location.hash) && window.KS2.view(app, resetButton);
    if (listening) listeningView(listening); else if (exam) examView(exam); else if (!ks2) board();
    // Bigger text on every FCE screen (FCE reading tests, FCE listening tests, FCE board sections).
    document.documentElement.classList.toggle("fce-large", !!listening || textLevel(exam) || !!ks2 || /^#(fce|gept|ks2)-/.test(location.hash));
    app.focus({preventScroll:true});
    const section = !listening && !exam && !ks2 && /^#(fce-listening|pet-listening|ket-listening|fce-reading|pet-reading|gept-reading|ks2-reading|ks2-spag)$/.test(location.hash) ? document.querySelector(location.hash) : null;
    if (section) section.scrollIntoView({block:"start"});
  }
  addEventListener("hashchange", render);
  document.addEventListener("click", event => {
    const partLink = event.target.closest(".part-nav a");
    if (partLink) {
      event.preventDefault();
      const target = document.getElementById(decodeURIComponent(partLink.getAttribute("href").slice(1)));
      if (target) {
        const nav = partLink.closest(".part-nav");
        const offset = 68 + (nav ? nav.offsetHeight : 0) + 12;
        scrollTo({top: target.getBoundingClientRect().top + scrollY - offset, behavior: "smooth"});
      }
      return;
    }
    const exam = currentExam();
    const listening = currentListening();
    const listeningChoice = event.target.closest(".listening-choice");
    if (listening && listeningChoice) {
      const answers = load(stateKey(listening.id));
      answers[listeningChoice.dataset.q] = listeningChoice.dataset.value;
      save(stateKey(listening.id), answers);
      listeningView(listening);
      document.querySelector(`#q-${listeningChoice.dataset.q}`)?.scrollIntoView({block:"center"});
      return;
    }
    // Two-column reading: a vocabulary lookup inside an option must never
    // count as choosing that option.
    if (exam && !event.target.closest(".lk")) {
      const jump = event.target.closest("[data-gap-jump]");
      if (jump) { const q = document.getElementById(`q-${jump.dataset.gapJump}`); if (q) { q.scrollIntoView({block: "center", behavior: "smooth"}); q.classList.add("flash"); setTimeout(() => q.classList.remove("flash"), 1200); q.querySelector("input")?.focus({preventScroll: true}); } return; }
      const picked = event.target.closest(".rd-opt[data-q], .rd-chip[data-q]");
      if (picked) { recordAnswer(exam, +picked.dataset.q, picked.dataset.value); return; }
    }
    const choice = event.target.closest(".choice");
    if (exam && choice) {
      const answers = load(stateKey(exam.id)); answers[choice.dataset.q] = choice.dataset.value; save(stateKey(exam.id), answers); examView(exam); document.querySelector(`#q-${choice.dataset.q}`)?.scrollIntoView({block:"center"}); return;
    }
    const say = event.target.closest("[data-say]");
    if (say) { speak(say.dataset.say); return; }
    const lk = event.target.closest(".lk");
    const curTest = exam || listening;
    if (curTest && lk) {
      const id = lk.dataset.p ? `p|${lk.dataset.p}` : `w|${lk.dataset.k}|${lk.dataset.i || 0}`;
      const e = fceEntry(id); if (!e) return;
      const shown = lk.textContent.replace(/\s+/g, " ").trim();
      speak(shown);
      const reviewed = load(wordsKey(curTest.id)); reviewed[id] = true; save(wordsKey(curTest.id), reviewed);
      const base = !e.phrase && shown.toLowerCase() !== e.word.toLowerCase() ? `<small class="wc-base">from: ${esc(e.word)}</small>` : "";
      wordCard.innerHTML = `<div class="wc-head"><strong>${esc(shown)}</strong><button type="button" class="wc-say" data-say="${esc(shown)}" aria-label="Play again">🔊</button></div>${base}<span class="wc-pos">${esc(e.pos)}</span><p class="wc-def">${esc(e.def)}</p><p class="wc-zh">${esc(e.zh)}</p>`;
      wordCard.hidden = false; wordCard.dataset.y = scrollY;
      document.querySelectorAll(".lk.active").forEach(b => b.classList.remove("active")); lk.classList.add("active");
      const rect = lk.getBoundingClientRect(); const w = wordCard.offsetWidth || 280, h = wordCard.offsetHeight || 170;
      wordCard.style.left = `${Math.min(innerWidth - w - 12, Math.max(12, rect.left))}px`;
      wordCard.style.top = `${rect.bottom + 8 + h > innerHeight ? Math.max(76, rect.top - h - 8) : rect.bottom + 8}px`;
      const list = document.querySelector("#reviewList"); if (list) list.innerHTML = reviewHtml(reviewed);
      return;
    }
    const lookup = event.target.closest(".lookup");
    const currentTest = exam || listening;
    if (currentTest && lookup) {
      const word = lookup.dataset.word; const [pos, zh] = dict[word]; const reviewed = load(wordsKey(currentTest.id)); reviewed[word]=true; save(wordsKey(currentTest.id),reviewed);
      wordCard.innerHTML = `<strong>${esc(word)}</strong><span>${esc(pos)}</span><p>${esc(zh)}</p>`; wordCard.hidden=false;
      const rect=lookup.getBoundingClientRect(); wordCard.style.left=`${Math.min(innerWidth-260,Math.max(12,rect.left))}px`; wordCard.style.top=`${Math.min(innerHeight-150,rect.bottom+8)}px`;
      document.querySelector("#reviewList").innerHTML=reviewHtml(reviewed); return;
    }
    const remove = event.target.closest("[data-remove-word]");
    if (currentTest && remove) { const reviewed=load(wordsKey(currentTest.id)); delete reviewed[remove.dataset.removeWord]; save(wordsKey(currentTest.id),reviewed); document.querySelector("#reviewList").innerHTML=reviewHtml(reviewed); return; }
    if (!event.target.closest("#wordCard")) { wordCard.hidden=true; document.querySelectorAll(".lk.active").forEach(b => b.classList.remove("active")); }
  });
  document.addEventListener("change", event => {
    const listening=currentListening();
    if (listening && event.target.matches(".listening-gap")) {
      const answers=load(stateKey(listening.id)); answers[event.target.dataset.q]=event.target.value.trim(); save(stateKey(listening.id),answers); listeningView(listening); document.querySelector(`#q-${event.target.dataset.q}`)?.scrollIntoView({block:"center"}); return;
    }
    const exam=currentExam(); if(!exam || !event.target.matches(".gap-input")) return;
    if (event.target.matches(".rd-gap")) { const n = +event.target.dataset.q; recordAnswer(exam, n, event.target.value.trim()); const next = document.querySelector(`.rd-gap[data-q="${n + 1}"]`); if (next && !next.value) next.focus({preventScroll: true}); return; }
    const answers=load(stateKey(exam.id)); answers[event.target.dataset.q]=event.target.value.trim(); save(stateKey(exam.id),answers); examView(exam); document.querySelector(`#q-${event.target.dataset.q}`)?.scrollIntoView({block:"center"});
  });
  document.addEventListener("keydown", event => {
    const pick = event.target.closest && event.target.closest(".rd-opt[data-q], .rd-chip[data-q], [data-gap-jump]");
    if (pick && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); pick.click(); return; }
    if (event.key === "Enter" && event.target.matches && event.target.matches(".rd-gap")) { event.preventDefault(); event.target.blur(); return; }
    const listening=currentListening();
    if (!listening || event.key !== "Enter" || !event.target.matches(".listening-gap")) return;
    event.preventDefault();
    const questionNumber=event.target.dataset.q;
    const answers=load(stateKey(listening.id)); answers[questionNumber]=event.target.value.trim(); save(stateKey(listening.id),answers); listeningView(listening); document.querySelector(`#q-${questionNumber}`)?.scrollIntoView({block:"center"});
  });
  addEventListener("scroll", () => { if (!wordCard.hidden && document.querySelector(".lk.active") && Math.abs(scrollY - (+wordCard.dataset.y || 0)) > 80) { wordCard.hidden = true; document.querySelectorAll(".lk.active").forEach(b => b.classList.remove("active")); } }, {passive:true});
  resetButton.addEventListener("click",()=>{if(window.KS2 && window.KS2.current()){window.KS2.reset();return;}const test=currentExam() || currentListening(); if(test && confirm(`Reset all answers for ${test.shortTitle}?`)){localStorage.removeItem(stateKey(test.id)); render();}});
  document.querySelector("#fontToggle").addEventListener("click",()=>document.body.classList.toggle("large-text"));
  if (!location.hash) location.hash="#board"; else render();
})();
