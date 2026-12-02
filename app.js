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
      <section class="board-section listening-section" id="fce-listening"><div><p class="eyebrow">B2 level</p><h2>FCE Listening Tests</h2></div><div class="card-grid">${listeningCards("FCE")}</div></section>`;
  }

  // ---- Answering inside the clean text: options are the real sentences, ----
  // ---- and the answer + explanation appear the moment one is chosen.   ----
  const activeGap = {};
  const noteFor = (examId, n) => ((window.READING_NOTES || {})[examId] || {})[n];
  const answerFor = (p, n) => p.answers[n - p.range[0]];
  const letterOf = el => (el.querySelector("b")?.textContent || "").trim().charAt(0).toUpperCase();

  function explainNode(exam, p, n, saved) {
    const ans = answerFor(p, n);
    const ok = isCorrect(saved, ans);
    const note = noteFor(exam.id, n) || {};
    const box = document.createElement("div");
    box.className = `tx-explain ${ok ? "ok" : "no"}`;
    box.innerHTML = `<p class="verdict">${ok ? "✓ 答對了" : "✗ 答錯了"} · 正解 <strong>${esc(accepted(ans).join(" / "))}</strong></p>
      ${note.ev ? `<p class="evidence"><span>原文線索</span>“${esc(note.ev)}”</p>` : ""}
      ${note.why ? `<p class="why-en">${esc(note.why)}</p>` : ""}
      <p class="why-zh">${esc(note.zh || p.explanation)}</p>`;
    return box;
  }

  function markOption(el, chosen, isAnswer, revealed) {
    el.classList.toggle("chosen", chosen);
    el.classList.toggle("is-answer", revealed && isAnswer);
    el.classList.toggle("is-wrong", revealed && chosen && !isAnswer);
    const old = el.querySelector(".tx-mark");
    if (old) old.remove();
    if (!revealed) return;
    if (isAnswer || chosen) {
      const mark = document.createElement("span");
      mark.className = "tx-mark";
      mark.textContent = isAnswer ? "✓" : "✗";
      el.append(mark);
    }
  }

  function wireChoicePart(root, exam, p, answers) {
    root.querySelectorAll(".tx-q").forEach(q => {
      const n = parseInt(q.querySelector(".tx-num")?.textContent, 10);
      if (!n) return;
      const saved = answers[n] ?? "";
      let node = q.nextElementSibling, last = null;
      while (node && node.classList.contains("tx-opt")) {
        const label = letterOf(node);
        node.dataset.q = n; node.dataset.value = label;
        node.setAttribute("role", "button"); node.setAttribute("tabindex", "0");
        markOption(node, saved === label, answerFor(p, n) === label, !!saved);
        last = node; node = node.nextElementSibling;
      }
      if (saved && last) last.after(explainNode(exam, p, n, saved));
      else if (last) { const hint = document.createElement("p"); hint.className = "tx-hint"; hint.textContent = "選一個選項，答案與解析會立刻出現。"; last.after(hint); }
    });
  }

  function wireMatchPart(root, exam, p, answers) {
    const labels = {};
    root.querySelectorAll(".tx-sub").forEach(sub => {
      const text = sub.textContent.trim();
      const letter = text.charAt(0).toUpperCase();
      if ((p.labels || []).includes(letter) && /^[A-Z][\s.)]/.test(text)) labels[letter] = text.slice(1).replace(/^[\s.)]+/, "");
    });
    const letters = (p.labels || []).filter(l => labels[l]);
    if (!letters.length) return;
    root.querySelectorAll(".tx-q").forEach(q => {
      const n = parseInt(q.querySelector(".tx-num")?.textContent, 10);
      if (!n) return;
      const saved = answers[n] ?? "";
      const row = document.createElement("div");
      row.className = "tx-chiprow";
      row.innerHTML = letters.map(l => {
        const chosen = saved === l, isAnswer = answerFor(p, n) === l;
        const cls = ["tx-chip", chosen ? "chosen" : "", saved && isAnswer ? "is-answer" : "", saved && chosen && !isAnswer ? "is-wrong" : ""].filter(Boolean).join(" ");
        return `<span class="${cls}" role="button" tabindex="0" data-q="${n}" data-value="${l}"><b>${esc(l)}</b> ${esc(labels[l])}${saved ? (isAnswer ? ` <span class="tx-mark">✓</span>` : chosen ? ` <span class="tx-mark">✗</span>` : "") : ""}</span>`;
      }).join("");
      q.after(row);
      if (saved) row.after(explainNode(exam, p, n, saved));
    });
  }

  function wireGapPart(root, exam, p, answers) {
    const gaps = [...root.querySelectorAll(".gap-box")];
    const list = root.querySelector(".tx-list");
    if (!list) return;
    const numbers = gaps.map(g => parseInt(g.textContent, 10)).filter(Boolean);
    let active = activeGap[p.id];
    if (!numbers.includes(active)) active = numbers.find(n => !(answers[n] ?? "")) ?? numbers[0];
    activeGap[p.id] = active;

    gaps.forEach(g => {
      const n = parseInt(g.textContent, 10);
      const saved = answers[n] ?? "";
      g.dataset.gap = n;
      g.setAttribute("role", "button"); g.setAttribute("tabindex", "0");
      g.classList.toggle("active", n === active);
      g.classList.toggle("filled", !!saved);
      g.classList.toggle("is-answer", !!saved && isCorrect(saved, answerFor(p, n)));
      g.classList.toggle("is-wrong", !!saved && !isCorrect(saved, answerFor(p, n)));
      g.textContent = saved ? `${n} → ${saved}` : String(n);
    });

    const next = numbers.find(n => n !== active && !(answers[n] ?? ""));
    const banner = document.createElement("p");
    banner.className = "tx-gap-banner";
    banner.innerHTML = `正在作答：<b>Gap ${active}</b> — 從下面的句子選一句（點上方任一空格可切換題號）${
      next ? `<button type="button" class="gap-next" data-gap-next="${next}" data-part="${p.id}">下一格 ${next} →</button>` : ""}`;
    list.before(banner);

    list.querySelectorAll(".tx-opt").forEach(node => {
      const label = letterOf(node);
      node.dataset.gapOption = label;
      node.setAttribute("role", "button"); node.setAttribute("tabindex", "0");
      const saved = answers[active] ?? "";
      markOption(node, saved === label, answerFor(p, active) === label, !!saved);
      const used = numbers.filter(n => n !== active && (answers[n] ?? "") === label);
      node.classList.toggle("used-elsewhere", used.length > 0);
    });
    const saved = answers[active] ?? "";
    if (saved) list.after(explainNode(exam, p, active, saved));
  }

  function wireInText(exam, answers) {
    exam.parts.forEach(p => {
      const root = document.querySelector(`.part-card.in-text[data-part="${p.id}"]`);
      if (!root) return;
      const questionCount = root.querySelectorAll(".tx-q").length;
      const optionCount = root.querySelectorAll(".tx-opt").length;
      if (root.querySelector(".gap-box")) wireGapPart(root, exam, p, answers);
      else if (questionCount && optionCount >= questionCount * 2) wireChoicePart(root, exam, p, answers);
      else if (questionCount) wireMatchPart(root, exam, p, answers);
    });
  }

  function recordAnswer(exam, n, value) {
    const answers = load(stateKey(exam.id));
    answers[n] = value;
    save(stateKey(exam.id), answers);
    const keep = scrollY;
    examView(exam);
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
      const pages = textLevel(exam) && p.pages.every(pg => fceHtml[pageKey(pg.image)])
        ? `<div class="text-source"><p class="text-source-tip">Tap an <span class="tip-word">underlined word</span> or <span class="tip-phrase">phrase</span> to hear it and see its meaning.</p>${p.pages.map(pg => `<article class="text-page">${fceHtml[pageKey(pg.image)]}</article>`).join("")}</div>`
        : p.pages.map((pg, idx) => `<figure class="source-page"><a href="${pg.image}" target="_blank" title="Open full-size source page"><img src="${pg.image}" alt="${esc(exam.shortTitle)} ${esc(p.title)} source page ${idx+1}" loading="lazy"></a><details><summary>Clickable text transcript</summary><div class="transcript">${clickable(pg.transcript)}</div></details></figure>`).join("");
      // FCE parts that have a clean text version are answered in the text itself:
      // no page scan, no separate A/B/C/D panel on the right.
      const inText = textLevel(exam) && p.pages.every(pg => fceHtml[pageKey(pg.image)]);
      const scored = p.answers.filter((a, i) => isCorrect(answers[p.range[0] + i] ?? "", a)).length;
      const tried = p.answers.filter((a, i) => (answers[p.range[0] + i] ?? "") !== "").length;
      const status = inText
        ? (tried ? `${scored} / ${tried} 答對` : "尚未作答")
        : (partDone ? "Completed" : "In progress");
      if (inText) return `<section class="part-card in-text" id="${p.id}" data-part="${p.id}"><div class="part-heading"><div><p class="eyebrow">Questions ${p.range[0]}–${p.range[1]}</p><h2>${esc(p.title)}</h2></div><span class="part-status ${partDone?"done":""}">${status}</span></div>
        <div class="source-column wide">${pages}</div></section>`;
      return `<section class="part-card" id="${p.id}"><div class="part-heading"><div><p class="eyebrow">Questions ${p.range[0]}–${p.range[1]}</p><h2>${esc(p.title)}</h2></div><span class="part-status ${partDone?"done":""}">${status}</span></div>
        <div class="practice-grid"><div class="source-column">${pages}</div><div class="answer-column"><div class="answer-panel"><h3>Your answers</h3>${questions.join("")}</div>
        <div class="translation-note ${partDone?"revealed":""}">${partDone ? "✓ Part completed. The supplied source has no verified Traditional Chinese passage translation, so no full translation is shown." : "Finish every question in this part to unlock the translation area."}</div></div></div></section>`;
    }).join("");
    app.innerHTML = `<section class="exam-hero"><a href="#board" class="back-link">← Practice board</a><p class="eyebrow">${esc(exam.level)} reading practice</p><h1>${esc(exam.title)}</h1><p>${esc(exam.sourceNote)}</p><div class="exam-progress"><strong>${answered} / ${exam.questionCount}</strong><span>answered</span><div class="progress"><span style="width:${Math.round(answered/exam.questionCount*100)}%"></span></div></div></section>
      <nav class="part-nav" aria-label="Test parts">${exam.parts.map(p=>`<a href="#${p.id}">${p.title.replace(/^Part \d+: /, "")}</a>`).join("")}</nav>
      ${parts}<section class="review-card"><div><p class="eyebrow">Personal word bank</p><h2>Words you looked up</h2></div><div id="reviewList">${reviewHtml(reviewed)}</div></section>`;
    wireInText(exam, answers);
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
    if (listening) listeningView(listening); else if (exam) examView(exam); else board();
    // Bigger text on every FCE screen (FCE reading tests, FCE listening tests, FCE board sections).
    document.documentElement.classList.toggle("fce-large", !!listening || textLevel(exam) || /^#(fce|gept)-/.test(location.hash));
    app.focus({preventScroll:true});
    const section = !listening && !exam && /^#(fce-listening|pet-listening|ket-listening|fce-reading|pet-reading|gept-reading)$/.test(location.hash) ? document.querySelector(location.hash) : null;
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
    // Answering inside the clean text. A vocabulary lookup inside an option
    // must never count as choosing that option.
    if (exam && !event.target.closest(".lk")) {
      const gapNext = event.target.closest("[data-gap-next]");
      if (gapNext) { activeGap[gapNext.dataset.part] = +gapNext.dataset.gapNext; const keep = scrollY; examView(exam); scrollTo({top: keep}); return; }
      const gapBox = event.target.closest(".gap-box[data-gap]");
      if (gapBox) {
        const part = exam.parts.find(p => gapBox.closest(`[data-part="${p.id}"]`));
        if (part) { activeGap[part.id] = +gapBox.dataset.gap; const keep = scrollY; examView(exam); scrollTo({top: keep}); }
        return;
      }
      const gapOpt = event.target.closest(".tx-opt[data-gap-option]");
      if (gapOpt) {
        const part = exam.parts.find(p => gapOpt.closest(`[data-part="${p.id}"]`));
        if (part && activeGap[part.id]) recordAnswer(exam, activeGap[part.id], gapOpt.dataset.gapOption);
        return;
      }
      const picked = event.target.closest(".tx-opt[data-q], .tx-chip[data-q]");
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
    const answers=load(stateKey(exam.id)); answers[event.target.dataset.q]=event.target.value.trim(); save(stateKey(exam.id),answers); examView(exam); document.querySelector(`#q-${event.target.dataset.q}`)?.scrollIntoView({block:"center"});
  });
  document.addEventListener("keydown", event => {
    const pick = event.target.closest && event.target.closest(".tx-opt[data-q], .tx-chip[data-q], .tx-opt[data-gap-option], .gap-box[data-gap]");
    if (pick && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); pick.click(); return; }
    const listening=currentListening();
    if (!listening || event.key !== "Enter" || !event.target.matches(".listening-gap")) return;
    event.preventDefault();
    const questionNumber=event.target.dataset.q;
    const answers=load(stateKey(listening.id)); answers[questionNumber]=event.target.value.trim(); save(stateKey(listening.id),answers); listeningView(listening); document.querySelector(`#q-${questionNumber}`)?.scrollIntoView({block:"center"});
  });
  addEventListener("scroll", () => { if (!wordCard.hidden && document.querySelector(".lk.active") && Math.abs(scrollY - (+wordCard.dataset.y || 0)) > 80) { wordCard.hidden = true; document.querySelectorAll(".lk.active").forEach(b => b.classList.remove("active")); } }, {passive:true});
  resetButton.addEventListener("click",()=>{const test=currentExam() || currentListening(); if(test && confirm(`Reset all answers for ${test.shortTitle}?`)){localStorage.removeItem(stateKey(test.id)); render();}});
  document.querySelector("#fontToggle").addEventListener("click",()=>document.body.classList.toggle("large-text"));
  if (!location.hash) location.hash="#board"; else render();
})();
