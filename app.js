const STORAGE_KEY = 'edu-classlists';
let latestScript = '';

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function renderChips(container, items) {
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = '<span class="tiny">Nessun elemento estratto finora.</span>';
    return;
  }
  items.forEach((item) => {
    const span = document.createElement('span');
    span.className = 'chip';
    span.textContent = item;
    container.appendChild(span);
  });
}

function renderGroups(container, groups) {
  container.innerHTML = '';
  if (!groups.length) {
    container.innerHTML = '<span class="tiny">Nessun gruppo generato.</span>';
    return;
  }
  groups.forEach((group, idx) => {
    const card = document.createElement('div');
    card.className = 'group-card';
    const title = document.createElement('div');
    title.className = 'group-title';
    title.textContent = `Gruppo ${idx + 1}`;
    const list = document.createElement('div');
    list.className = 'group-list';
    group.forEach((name) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = name;
      list.appendChild(chip);
    });
    card.appendChild(title);
    card.appendChild(list);
    container.appendChild(card);
  });
}

function notifyClassesUpdated() {
  document.dispatchEvent(new CustomEvent('classes:updated'));
}

// ----- Pagine e launcher -----
const viewState = {
  page: 'studenti',
  selected: {
    docente: 'class-manager',
    studenti: 'timer'
  },
  subcat: {
    docente: 'estrazione',
    studenti: 'tempo'
  }
};

function filterBySubcategory(page, subcat) {
  viewState.subcat[page] = subcat;
  document.querySelectorAll(`.subcat-btn[data-page="${page}"], .subcat-card[data-page="${page}"]`).forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.subcategory === subcat);
  });
  document.querySelectorAll(`.app-card[data-page="${page}"]`).forEach((btn) => {
    const match = btn.dataset.subcategory === subcat;
    btn.classList.toggle('hidden', !match);
    if (!match) btn.classList.remove('active');
  });
  const visibleCards = Array.from(document.querySelectorAll(`.tool-card[data-page="${page}"]`)).filter(
    (card) => card.dataset.subcategory === subcat
  );
  document.querySelectorAll(`.tool-card[data-page="${page}"]`).forEach((card) => {
    card.classList.toggle('hidden', card.dataset.subcategory !== subcat);
  });
  if (visibleCards.length && !visibleCards.some((c) => c.dataset.tool === viewState.selected[page])) {
    selectTool(page, visibleCards[0].dataset.tool, false);
  } else {
    selectTool(page, viewState.selected[page], false);
  }
}

function activatePage(page) {
  viewState.page = page;
  document.querySelectorAll('[data-page-btn]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.pageBtn === page);
  });
  document.querySelectorAll('.page').forEach((section) => {
    section.classList.toggle('active', section.dataset.page === page);
  });
  filterBySubcategory(page, viewState.subcat[page]);
}

function selectTool(page, tool, updateSubcat = true) {
  const card = document.querySelector(`.tool-card[data-page="${page}"][data-tool="${tool}"]`);
  if (!card) return;
  const subcat = card.dataset.subcategory;
  viewState.selected[page] = tool;
  if (updateSubcat) {
    filterBySubcategory(page, subcat);
  }
  document.querySelectorAll(`.app-card[data-page="${page}"]`).forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
  document.querySelectorAll(`.tool-card[data-page="${page}"]`).forEach((c) => {
    c.classList.toggle('active', c.dataset.tool === tool);
  });
}

function initNavigation() {
  document.querySelectorAll('[data-page-btn]').forEach((btn) => {
    btn.addEventListener('click', () => activatePage(btn.dataset.pageBtn));
  });

  document.querySelectorAll('.app-card').forEach((card) => {
    card.addEventListener('click', () => selectTool(card.dataset.page, card.dataset.tool));
  });

  document.querySelectorAll('.subcat-btn, .subcat-card').forEach((btn) => {
    btn.addEventListener('click', () => filterBySubcategory(btn.dataset.page, btn.dataset.subcategory));
  });
}

// ----- Estrazione ad esaurimento -----
function initExhaustiveDraw() {
  const countInput = document.getElementById('exhaustive-count');
  const shuffleBtn = document.getElementById('exhaustive-shuffle');
  const nextBtn = document.getElementById('exhaustive-next');
  const resetBtn = document.getElementById('exhaustive-reset');
  const statusEl = document.getElementById('exhaustive-status');
  const outputEl = document.getElementById('exhaustive-output');

  const state = { pool: [], drawn: [] };

  function updateStatus() {
    const total = state.pool.length + state.drawn.length;
    const remaining = state.pool.length;
    if (!total) {
      statusEl.textContent = 'Pronto a partire. Inserisci il numero di studenti e premi Mescola.';
      renderChips(outputEl, []);
      return;
    }
    statusEl.textContent = `Estratti ${state.drawn.length}/${total} studenti. Rimasti: ${remaining}`;
    renderChips(outputEl, state.drawn);
  }

  function shuffle() {
    const n = Number(countInput.value);
    if (!Number.isFinite(n) || n <= 0) {
      statusEl.textContent = 'Inserisci un numero di studenti valido.';
      return;
    }
    state.pool = Array.from({ length: n }, (_, i) => i + 1);
    shuffleArray(state.pool);
    state.drawn = [];
    statusEl.textContent = `Generato ordine casuale per ${n} studenti.`;
    renderChips(outputEl, state.drawn);
  }

  function drawNext() {
    if (!state.pool.length) {
      statusEl.textContent = 'Nessuno studente da estrarre. Premi Mescola o Reset.';
      return;
    }
    const value = state.pool.shift();
    state.drawn.push(value);
    updateStatus();
    statusEl.textContent = `Estratto: ${value} — rimasti ${state.pool.length}.`;
  }

  function reset() {
    state.pool = [];
    state.drawn = [];
    statusEl.textContent = 'Reset effettuato. Pronto a creare un nuovo ordine.';
    renderChips(outputEl, state.drawn);
  }

  shuffleBtn.addEventListener('click', shuffle);
  nextBtn.addEventListener('click', drawNext);
  resetBtn.addEventListener('click', reset);
}

// ----- Estrazione mirata con classi salvate -----
function loadClasses() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && typeof data === 'object') return data;
  } catch (e) {
    // ignore
  }
  return { "Esempio": ['Alfa', 'Beta', 'Gamma'] };
}

function saveClasses(classes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(classes));
}

function initTargetedDraw() {
  const classSelect = document.getElementById('targeted-class-select');
  const openManagerBtn = document.getElementById('targeted-open-manager');
  const shuffleBtn = document.getElementById('targeted-shuffle');
  const nextBtn = document.getElementById('targeted-next');
  const resetBtn = document.getElementById('targeted-reset');
  const statusEl = document.getElementById('targeted-status');
  const outputEl = document.getElementById('targeted-output');

  const state = { pool: [], drawn: [] };
  let classes = loadClasses();

  function refreshSelect() {
    classSelect.innerHTML = '';
    Object.keys(classes).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = key;
      classSelect.appendChild(opt);
    });
    if (!classSelect.value && classSelect.options.length) {
      classSelect.value = classSelect.options[0].value;
    }
    loadSelectedClass();
  }

  function loadSelectedClass() {
    const key = classSelect.value;
    if (!key || !classes[key]) {
      statusEl.textContent = 'Seleziona una classe valida.';
    } else {
      statusEl.textContent = `Classe "${key}" pronta per l'estrazione.`;
    }
  }

  function shuffle() {
    const key = classSelect.value;
    const absent = new Set(document.getElementById('targeted-absent').value.split(/\r?\n/).map(x => x.trim()).filter(Boolean));
    const list = key && classes[key] ? classes[key].filter(name => !absent.has(name)) : [];
    if (!list.length) {
      statusEl.textContent = 'Nessun nome in elenco. Apri la gestione classi.';
      renderChips(outputEl, []);
      return;
    }
    state.pool = shuffleArray([...list]);
    state.drawn = [];
    statusEl.textContent = `Mischiati ${list.length} nomi. Pronto a pescare.`;
    renderChips(outputEl, state.drawn);
  }

  function drawNext() {
    if (!state.pool.length) {
      statusEl.textContent = 'Elenco terminato o non creato. Premi Mescola per ripartire.';
      return;
    }
    const value = state.pool.shift();
    state.drawn.push(value);
    statusEl.textContent = `Estratto: ${value}`;
    renderChips(outputEl, state.drawn);
  }

  function reset() {
    state.pool = [];
    state.drawn = [];
    statusEl.textContent = 'Reset effettuato. Seleziona una classe e premi Mescola.';
    renderChips(outputEl, state.drawn);
  }

  classSelect.addEventListener('change', () => { state.pool = []; state.drawn = []; renderChips(outputEl, []); loadSelectedClass(); });
  openManagerBtn?.addEventListener('click', () => {
    selectTool('docente', 'class-manager');
    document.getElementById('class-manager')?.scrollIntoView({ behavior: 'smooth' });
  });
  shuffleBtn.addEventListener('click', shuffle);
  nextBtn.addEventListener('click', drawNext);
  resetBtn.addEventListener('click', reset);

  document.addEventListener('classes:updated', () => {
    classes = loadClasses();
    refreshSelect();
  });

  refreshSelect();
}

// ----- Gestione classi (condivisa) -----
function initClassManager() {
  const classSelect = document.getElementById('manager-class-select');
  const nameInput = document.getElementById('manager-class-name');
  const namesArea = document.getElementById('manager-names');
  const saveBtn = document.getElementById('manager-save');
  const deleteBtn = document.getElementById('manager-delete');
  const statusEl = document.getElementById('manager-status');

  let classes = loadClasses();

  function refreshSelect() {
    classSelect.innerHTML = '';
    Object.keys(classes).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = key;
      classSelect.appendChild(opt);
    });
    if (!classSelect.value && classSelect.options.length) {
      classSelect.value = classSelect.options[0].value;
    }
    loadSelectedClass();
  }

  function loadSelectedClass() {
    const key = classSelect.value;
    if (key && classes[key]) {
      nameInput.value = key;
      namesArea.value = classes[key].join('\n');
      statusEl.textContent = `Classe "${key}" caricata.`;
    } else {
      nameInput.value = '';
      namesArea.value = '';
      statusEl.textContent = 'Crea una nuova classe o selezionane una.';
    }
  }

  function parseNames() {
    return namesArea.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function saveClass() {
    const name = nameInput.value.trim();
    const names = parseNames();
    if (!name) {
      statusEl.textContent = 'Dai un nome alla classe per salvarla.';
      return;
    }
    if (!names.length) {
      statusEl.textContent = 'Inserisci almeno un nome per salvare la classe.';
      return;
    }
    classes[name] = names;
    saveClasses(classes);
    statusEl.textContent = `Classe "${name}" salvata (${names.length} nomi).`;
    refreshSelect();
    classSelect.value = name;
    notifyClassesUpdated();
  }

  function deleteClass() {
    const key = classSelect.value;
    if (!key || !classes[key]) {
      statusEl.textContent = 'Nessuna classe da eliminare.';
      return;
    }
    if (!confirm(`Eliminare la classe ${key}?`)) return;
    delete classes[key];
    saveClasses(classes);
    statusEl.textContent = `Classe "${key}" eliminata.`;
    refreshSelect();
    namesArea.value = '';
    notifyClassesUpdated();
  }

  classSelect.addEventListener('change', loadSelectedClass);
  saveBtn.addEventListener('click', saveClass);
  deleteBtn.addEventListener('click', deleteClass);

  refreshSelect();
}

// ----- Gruppi casuali con classi salvate -----
function initGroupGenerator() {
  const classSelect = document.getElementById('groups-class-select');
  const sizeInput = document.getElementById('groups-size');
  const remainderSelect = document.getElementById('groups-remainder-mode');
  const generateBtn = document.getElementById('groups-generate');
  const reshuffleBtn = document.getElementById('groups-reshuffle');
  const reloadBtn = document.getElementById('groups-copy');
  const openManagerBtn = document.getElementById('groups-open-manager');
  const statusEl = document.getElementById('groups-status');
  const outputEl = document.getElementById('groups-output');

  let classes = loadClasses();
  let lastList = [];

  function refreshSelect() {
    classSelect.innerHTML = '';
    Object.keys(classes).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = key;
      classSelect.appendChild(opt);
    });
    if (!classSelect.value && classSelect.options.length) {
      classSelect.value = classSelect.options[0].value;
    }
  }

  function getSelectedNames() {
    const key = classSelect.value;
    if (!key || !classes[key]) return [];
    const absent = new Set(document.getElementById('groups-absent').value.split(/\r?\n/).map(x => x.trim()).filter(Boolean));
    return classes[key].filter(name => !absent.has(name));
  }

  function getRemainderMode() {
    return remainderSelect?.value || 'small-last';
  }

  function buildGroups(list, size) {
    const shuffled = shuffleArray([...list]);
    if (!shuffled.length) return [];

    const total = shuffled.length;
    const baseGroups = Math.floor(total / size);
    const remainder = total % size;
    const groups = [];
    const remainderMode = getRemainderMode();

    if (remainder === 0 || remainderMode === 'small-last') {
      for (let i = 0; i < shuffled.length; i += size) {
        groups.push(shuffled.slice(i, i + size));
      }
      return groups;
    }

    if (remainderMode === 'distribute' && baseGroups > 0) {
      let index = 0;
      for (let g = 0; g < baseGroups; g += 1) {
        const extra = Math.floor(remainder / baseGroups) + (g < remainder % baseGroups ? 1 : 0);
        const groupSize = size + extra;
        groups.push(shuffled.slice(index, index + groupSize));
        index += groupSize;
      }
      return groups;
    }

    for (let i = 0; i < shuffled.length; i += size) {
      groups.push(shuffled.slice(i, i + size));
    }
    return groups;
  }

  function generate(useLast = false) {
    const size = Number(sizeInput.value);
    if (!Number.isInteger(size) || size <= 0) {
      statusEl.textContent = 'Inserisci una dimensione valida per i gruppi.';
      renderGroups(outputEl, []);
      return;
    }
    const list = getSelectedNames();
    if (!list.length) {
      statusEl.textContent = 'Seleziona una classe con almeno un nome.';
      renderGroups(outputEl, []);
      return;
    }
    lastList = list;
    let groups;
    if (document.getElementById('groups-mode').value === 'count') {
      const count = Math.floor(size);
      if (count > list.length) { statusEl.textContent = 'Il numero di gruppi non può superare quello dei presenti.'; return; }
      const shuffled = shuffleArray([...list]);
      groups = Array.from({ length: count }, () => []);
      shuffled.forEach((name, i) => groups[i % count].push(name));
    } else groups = buildGroups(list, Math.max(1, Math.floor(size)));
    const remainderMode = getRemainderMode();
    const mode = remainderMode === 'distribute' ? 'Distribuiti gli avanzi' : 'Gruppo finale più piccolo se necessario';
    statusEl.textContent = `Creati ${groups.length} gruppi con ${list.length} presenti. ${mode}.`;
    renderGroups(outputEl, groups);
  }

  function reloadClasses() {
    classes = loadClasses();
    refreshSelect();
    statusEl.textContent = 'Classi ricaricate. Puoi generare i gruppi.';
  }

  classSelect.addEventListener('change', () => {
    statusEl.textContent = 'Classe aggiornata. Premi "Genera gruppi".';
  });
  generateBtn.addEventListener('click', () => generate(false));
  reshuffleBtn.addEventListener('click', () => generate(true));
  reloadBtn.addEventListener('click', async () => {
    const groups = [...outputEl.querySelectorAll('.group-card')].map(card => `${card.querySelector('.group-title').textContent}: ${[...card.querySelectorAll('.chip')].map(chip => chip.textContent).join(', ')}`).join('\n');
    if (!groups) { statusEl.textContent = 'Genera prima i gruppi.'; return; }
    try { await navigator.clipboard.writeText(groups); statusEl.textContent = 'Gruppi copiati.'; } catch (_) { statusEl.textContent = 'Copia automatica non disponibile.'; }
  });
  openManagerBtn?.addEventListener('click', () => {
    selectTool('docente', 'class-manager');
    document.getElementById('class-manager')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.addEventListener('classes:updated', () => {
    classes = loadClasses();
    refreshSelect();
  });

  refreshSelect();
  renderGroups(outputEl, []);
}

// ----- Conversione voto -----
function initGradeConverter() {
  const scoreInput = document.getElementById('score-current');
  const maxInput = document.getElementById('score-max');
  const adjustInput = document.getElementById('score-adjust');
  const resultEl = document.getElementById('grade-result');
  const notesEl = document.getElementById('grade-notes');
  const meterEl = document.getElementById('grade-meter');
  const rounding = document.getElementById('grade-round');

  function update() {
    const score = Number(scoreInput.value);
    const max = Number(maxInput.value);
    const adjust = Number(adjustInput.value);
    if (scoreInput.value === '' || maxInput.value === '' || !Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max) {
      resultEl.textContent = 'Inserisci valori validi.';
      meterEl.style.width = '0%';
      return;
    }
    let grade = (score * 10) / max + (Number.isFinite(adjust) ? adjust : 0);
    const percentage = Math.max(0, Math.min((grade / 10) * 100, 100));
    meterEl.style.width = `${percentage}%`;
    const step = Number(rounding.value);
    const rounded = Math.round((grade + Number.EPSILON) / step) * step;
    resultEl.textContent = `Voto: ${rounded.toFixed(2)} / 10`;
    notesEl.textContent = `Formula: (${score} ÷ ${max}) × 10 + ${adjust || 0}. ${grade < 0 || grade > 10 ? 'Il risultato è fuori dalla scala 0–10.' : ''}`;
  }

  [scoreInput, maxInput, adjustInput, rounding].forEach((el) => el.addEventListener('input', update));
  update();
}

// ----- Form converter -----
function parseQuiz(inputText) {
  const lines = inputText.split(/\r?\n/);
  const questions = [];
  let current = null;
  const questionHeader = /^\s*\d+\.\s*(.*)$/;
  const optionLine = /^\s*(\*?)([A-Za-z]+)[\).]\s*(.*)$/;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const qMatch = questionHeader.exec(trimmed);
    if (qMatch) {
      if (current) questions.push(current);
      current = { question: qMatch[1].trim(), options: [] };
      return;
    }
    const oMatch = optionLine.exec(trimmed);
    if (oMatch && current) {
      current.options.push({ text: oMatch[3].trim(), correct: oMatch[1] === '*' });
    } else if (current) {
      current.question = `${current.question} ${trimmed}`;
    }
  });
  if (current) questions.push(current);
  return questions;
}

function escapeQuotes(text) {
  return text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildFormScript(inputText, options) {
  const { title, quizMode, limitCheckbox, limitValue } = options;
  const questions = parseQuiz(inputText);
  const quizFlag = quizMode ? 'true' : 'false';
  const lines = [
    'function myFunction() {',
    `  var form = FormApp.create("${escapeQuotes(title)}");`,
    `  form.setIsQuiz(${quizFlag});`
  ];

  questions.forEach((q) => {
    const escapedQuestion = escapeQuotes(q.question);
    if (!q.options.length) {
      lines.push('  var item = form.addParagraphTextItem();');
      lines.push(`  item.setTitle("${escapedQuestion}");`);
      if (quizMode) lines.push('  item.setPoints(1);');
      lines.push('  item.setRequired(true);');
      return;
    }

    const correctCount = q.options.filter((o) => o.correct).length;
    if (correctCount === 1 || (!quizMode && correctCount === 0)) {
      lines.push('  var item = form.addMultipleChoiceItem();');
    } else {
      lines.push('  var item = form.addCheckboxItem();');
    }

    const choices = q.options
      .map((o) => quizMode ? `item.createChoice("${escapeQuotes(o.text)}", ${o.correct ? 'true' : 'false'})` : `item.createChoice("${escapeQuotes(o.text)}")`)
      .join(', ');

    lines.push(`  item.setTitle("${escapedQuestion}").setChoices([${choices}]);`);
    if (quizMode) lines.push('  item.setPoints(1);');
    lines.push('  item.setRequired(true);');

    if (limitCheckbox && correctCount !== 1 && (quizMode || correctCount > 1)) {
      lines.push(`  item.setValidation(FormApp.createCheckboxValidation().requireSelectAtMost(${limitValue}).build());`);
    }
  });

  lines.push('  Logger.log(form.getEditUrl());');
  lines.push('}');

  latestScript = lines.join('\n');
  return { script: latestScript, questions };
}

function initFormConverter() {
  const titleInput = document.getElementById('form-title');
  const quizModeInput = document.getElementById('form-quiz-mode');
  const limitCheckbox = document.getElementById('form-limit');
  const limitValueInput = document.getElementById('form-limit-value');
  const textArea = document.getElementById('form-input');
  const convertBtn = document.getElementById('form-convert');
  const copyBtn = document.getElementById('form-copy');
  const downloadBtn = document.getElementById('form-download');
  const outputEl = document.getElementById('form-output');
  const previewEl = document.getElementById('form-preview');

  function renderPreview(questions) {
    if (!questions.length) {
      previewEl.innerHTML = '<p class="tiny">Nessuna domanda rilevata.</p>';
      return;
    }
    previewEl.replaceChildren();
    questions.forEach((q, idx) => {
      const item = document.createElement('div');
      item.className = 'question';
      const title = document.createElement('strong');
      title.textContent = `${idx + 1}. ${q.question}`;
      item.append(title);
      const list = document.createElement('ul');
      q.options.forEach((option) => { const li = document.createElement('li'); li.textContent = `${option.correct ? '✓ ' : ''}${option.text}`; list.append(li); });
      if (q.options.length) item.append(list);
      else { const info = document.createElement('p'); info.textContent = 'Risposta aperta'; item.append(info); }
      previewEl.append(item);
    });
  }

  function convert() {
    const questionsBefore = parseQuiz(textArea.value);
    const errors = [];
    if (!questionsBefore.length) errors.push('Inserisci almeno una domanda numerata.');
    questionsBefore.forEach((q, i) => {
      if (!q.question) errors.push(`Domanda ${i + 1}: manca il testo.`);
      if (q.options.some(o => !o.text)) errors.push(`Domanda ${i + 1}: una risposta è vuota.`);
      if (quizModeInput.checked && q.options.length && !q.options.some(o => o.correct)) errors.push(`Domanda ${i + 1}: indica almeno una risposta corretta con *.`);
      if (limitCheckbox.checked && q.options.filter(o => o.correct).length > Number(limitValueInput.value)) errors.push(`Domanda ${i + 1}: il limite è inferiore al numero di risposte corrette.`);
    });
    if (limitCheckbox.checked && (!Number.isInteger(Number(limitValueInput.value)) || Number(limitValueInput.value) < 1)) errors.push('Il limite deve essere un intero positivo.');
    const errorEl = document.getElementById('form-errors'); errorEl.hidden = !errors.length; errorEl.textContent = errors.join(' ');
    renderPreview(questionsBefore);
    if (errors.length) { latestScript = ''; outputEl.textContent = 'Correggi gli errori prima di generare lo script.'; return false; }
    const { script, questions } = buildFormScript(textArea.value, {
      title: titleInput.value || 'Untitled Form',
      quizMode: quizModeInput.checked,
      limitCheckbox: limitCheckbox.checked,
      limitValue: Number(limitValueInput.value) || 1
    });
    outputEl.textContent = script;
    renderPreview(questions);
    return true;
  }

  function copyScript() {
    if (!convert()) return;
    if (!navigator.clipboard) { outputEl.textContent += '\n// Copia automatica non disponibile; seleziona il testo.'; return; }
    navigator.clipboard.writeText(latestScript).then(() => {
      outputEl.textContent = `${latestScript}\n// Copiato negli appunti.`;
    }).catch(() => {
      outputEl.textContent = `${latestScript}\n// Copia non riuscita.`;
    });
  }

  function downloadScript() {
    if (!convert()) return;
    const blob = new Blob([latestScript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'form-converter.gs';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  convertBtn.addEventListener('click', convert);
  copyBtn.addEventListener('click', copyScript);
  downloadBtn.addEventListener('click', downloadScript);

  convert();
}

// ----- Timer -----
function initTimer() {
  const focusInput = document.getElementById('focus-minutes');
  const breakInput = document.getElementById('break-minutes');
  const toggleBtn = document.getElementById('timer-toggle');
  const resetBtn = document.getElementById('timer-reset');
  const displayEl = document.getElementById('timer-display');
  const modeEl = document.getElementById('timer-mode');
  const progressEl = document.getElementById('timer-progress');

  const circumference = 2 * Math.PI * 54;
  let timerId = null;
  let totalSeconds = 0;
  let remaining = 0;
  let mode = 'Pronto';
  let running = false;
  let deadline = 0;

  function format(seconds) {
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateDisplay() {
    const progress = totalSeconds ? 1 - remaining / totalSeconds : 0;
    progressEl.style.strokeDashoffset = circumference * (1 - progress);
    displayEl.textContent = format(Math.max(remaining, 0));
    modeEl.textContent = mode;
    toggleBtn.textContent = running ? 'Pausa' : 'Avvia';
  }

  function tick() {
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (!remaining) {
      clearInterval(timerId);
      if (mode === 'Studio') {
        mode = 'Pausa';
        totalSeconds = Math.max(1, Math.round(Number(breakInput.value || 5) * 60));
        remaining = totalSeconds;
        deadline = Date.now() + remaining * 1000;
        timerId = setInterval(tick, 250);
      } else { running = false; mode = 'Completato'; }
    }
    updateDisplay();
  }
  function toggle() {
    if (running) { tick(); clearInterval(timerId); running = false; updateDisplay(); return; }
    if (mode === 'Pronto' || mode === 'Completato') { mode = 'Studio'; totalSeconds = Math.max(1, Math.round(Number(focusInput.value || 25) * 60)); remaining = totalSeconds; }
    deadline = Date.now() + remaining * 1000;
    running = true;
    timerId = setInterval(tick, 250);
    updateDisplay();
  }

  function reset() {
    clearInterval(timerId);
    running = false;
    mode = 'Pronto';
    totalSeconds = Number(focusInput.value || 25) * 60;
    remaining = totalSeconds;
    updateDisplay();
  }

  toggleBtn.addEventListener('click', toggle);
  resetBtn.addEventListener('click', reset);
  focusInput.addEventListener('input', reset);
  breakInput.addEventListener('input', reset);
  reset();
}

// ----- Media -----
function initAverageCalculator() {
  const gradeInput = document.getElementById('avg-grade');
  const weightInput = document.getElementById('avg-weight');
  const addBtn = document.getElementById('avg-add');
  const clearBtn = document.getElementById('avg-clear');
  const listEl = document.getElementById('avg-list');
  const resultEl = document.getElementById('avg-result');

  const entries = [];
  let editing = -1;
  const cancelBtn = document.getElementById('avg-cancel');
  function cancelEdit() { editing = -1; addBtn.textContent = 'Aggiungi'; cancelBtn.hidden = true; gradeInput.value = ''; weightInput.value = '1'; }

  function render() {
    listEl.innerHTML = '';
    if (!entries.length) {
      listEl.innerHTML = '<span class="tiny">Aggiungi almeno un voto.</span>';
      resultEl.textContent = 'Media: n/d';
      return;
    }
    const totalWeight = entries.reduce((acc, e) => acc + e.weight, 0);
    const weighted = entries.reduce((acc, e) => acc + e.grade * e.weight, 0);
    const average = weighted / (totalWeight || 1);
    entries.forEach((e, idx) => {
      const row = document.createElement('span'); row.className = 'chip';
      const label = document.createElement('span'); label.textContent = `${e.grade} (×${e.weight})`;
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'inline-action'; edit.textContent = 'Modifica'; edit.setAttribute('aria-label', `Modifica voto ${e.grade}`);
      edit.addEventListener('click', () => { editing = idx; gradeInput.value = e.grade; weightInput.value = e.weight; addBtn.textContent = 'Salva modifica'; cancelBtn.hidden = false; gradeInput.focus(); });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'inline-action'; remove.textContent = 'Rimuovi'; remove.setAttribute('aria-label', `Rimuovi voto ${e.grade}`);
      remove.addEventListener('click', () => { entries.splice(idx, 1); cancelEdit(); render(); });
      row.append(label, edit, remove); listEl.appendChild(row);
    });
    resultEl.textContent = `Media: ${average.toFixed(2)} / 10`;
  }

  function add() {
    const grade = Number(gradeInput.value);
    const weight = Number(weightInput.value);
    if (!Number.isFinite(grade) || grade < 1 || grade > 10) {
      resultEl.textContent = 'Inserisci un voto tra 1 e 10.';
      return;
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      resultEl.textContent = 'Inserisci un peso positivo.';
      return;
    }
    if (editing >= 0) entries[editing] = { grade, weight };
    else entries.push({ grade, weight });
    cancelEdit();
    render();
  }

  function clearAll() {
    entries.length = 0;
    cancelEdit();
    render();
  }

  addBtn.addEventListener('click', add);
  cancelBtn.addEventListener('click', cancelEdit);
  clearBtn.addEventListener('click', clearAll);
  render();
}

// ----- Conversione basi -----
function parseInBase(value, base) {
  const symbols = '0123456789ABCDEF';
  const clean = value.trim().toUpperCase();
  if (!clean) throw new Error('Inserisci un numero.');
  if (!Number.isInteger(base) || base < 2 || base > 16) throw new Error('La base deve essere un intero tra 2 e 16.');
  let negative = false;
  let idx = 0;
  if (clean[0] === '-') {
    negative = true;
    idx = 1;
  }
  if (idx === clean.length) throw new Error('Inserisci almeno una cifra.');
  let total = 0n;
  for (; idx < clean.length; idx += 1) {
    const ch = clean[idx];
    const digit = symbols.indexOf(ch);
    if (digit < 0 || digit >= base) throw new Error(`Cifra non valida per base ${base}: ${ch}`);
    total = total * BigInt(base) + BigInt(digit);
  }
  return negative ? -total : total;
}

function toBaseString(value, base) {
  const symbols = '0123456789ABCDEF';
  if (!Number.isInteger(base) || base < 2 || base > 16) throw new Error('La base deve essere un intero tra 2 e 16.');
  let n = value;
  if (n === 0n) return '0';
  const negative = n < 0;
  if (negative) n = -n;
  let out = '';
  while (n > 0) {
    const digit = Number(n % BigInt(base));
    out = symbols[digit] + out;
    n /= BigInt(base);
  }
  return negative ? `-${out}` : out;
}

function initBaseConverter() {
  const inputEl = document.getElementById('baseconv-input');
  const fromEl = document.getElementById('baseconv-from');
  const toEl = document.getElementById('baseconv-to');
  const runBtn = document.getElementById('baseconv-run');
  const swapBtn = document.getElementById('baseconv-swap');
  const outputEl = document.getElementById('baseconv-output');
  const tableEl = document.getElementById('baseconv-table');

  function renderTable(valueBig) {
    const bases = [2, 8, 10, 16];
    const rows = bases
      .map((b) => `<tr><td>Base ${b}</td><td><code>${toBaseString(valueBig, b)}</code></td></tr>`)
      .join('');
    tableEl.innerHTML = `<table><tbody>${rows}</tbody></table>`;
  }

  function convert() {
    try {
      const fromBase = Number(fromEl.value);
      const toBase = Number(toEl.value);
      const valueBig = parseInBase(inputEl.value, fromBase);
      const converted = toBaseString(valueBig, toBase);
      const digits = inputEl.value.trim().replace(/^-/, '').toUpperCase().split('');
      const steps = digits.map((digit, i) => `${digit} × ${fromBase}^${digits.length - i - 1}`).join(' + ');
      let quotient = valueBig < 0n ? -valueBig : valueBig;
      const divisions = [];
      while (quotient > 0n) { const remainder = quotient % BigInt(toBase); const next = quotient / BigInt(toBase); divisions.push(`${quotient} ÷ ${toBase} = ${next}, resto ${remainder.toString(Number(toBase)).toUpperCase()}`); quotient = next; }
      if (!divisions.length) divisions.push('0 si rappresenta con 0 in ogni base.');
      outputEl.textContent = `${inputEl.value.trim()} (base ${fromBase}) = ${converted} (base ${toBase})\nScomposizione${valueBig < 0n ? ' (valore assoluto)' : ''}: ${steps} = ${valueBig < 0n ? -valueBig : valueBig} in base 10.\nDivisioni successive (leggi i resti dal basso):\n${divisions.join('\n')}`;
      renderTable(valueBig);
    } catch (err) {
      outputEl.textContent = err.message;
      tableEl.innerHTML = '';
    }
  }

  function swap() {
    try { inputEl.value = toBaseString(parseInBase(inputEl.value, Number(fromEl.value)), Number(toEl.value)); } catch (err) { outputEl.textContent = err.message; return; }
    const a = fromEl.value;
    fromEl.value = toEl.value;
    toEl.value = a;
    convert();
  }

  runBtn.addEventListener('click', convert);
  swapBtn.addEventListener('click', swap);
}

// Passaggi in colonna sui valori assoluti; la riduzione del segno è esplicita.
function binaryColumn(a, b, operation) {
  const second = operation === 'sub' ? -b : b;
  const abs = n => n < 0n ? -n : n;
  const sameSign = (a < 0n) === (second < 0n);
  let x = abs(a), y = abs(second);
  if (!sameSign && x < y) [x, y] = [y, x];
  const left = x.toString(2), right = y.toString(2), width = Math.max(left.length, right.length);
  let carry = 0; const steps = [];
  for (let i = 0; i < width; i += 1) {
    const p = Number((x >> BigInt(i)) & 1n), q = Number((y >> BigInt(i)) & 1n), incoming = carry;
    if (sameSign) {
      const sum = p + q + incoming; carry = sum >= 2 ? 1 : 0;
      steps.push(`Colonna ${i + 1} da destra: ${p} + ${q} + riporto ${incoming} = ${sum.toString(2)}; scrivi ${sum % 2}, riporto ${carry}.`);
    } else {
      let diff = p - incoming - q; carry = diff < 0 ? 1 : 0; if (diff < 0) diff += 2;
      steps.push(`Colonna ${i + 1} da destra: ${p} − ${q} − prestito ${incoming}; scrivi ${diff}, prestito successivo ${carry}.`);
    }
  }
  const result = sameSign ? x + y : x - y;
  return `Calcolo sui valori assoluti${sameSign ? ' (somma)' : ' (sottrazione del minore dal maggiore)'}:\n  ${left.padStart(width, ' ')}\n${sameSign ? '+' : '−'} ${right.padStart(width, ' ')}\n  ${'─'.repeat(width)}\n  ${result.toString(2)}\n${steps.join('\n')}${sameSign && carry ? '\nIl riporto finale diventa il bit più significativo.' : ''}\nIl segno del risultato segue le regole degli interi.`;
}

// ----- Operazioni binarie -----
function initBinOps() {
  const aEl = document.getElementById('binops-a');
  const bEl = document.getElementById('binops-b');
  const opEl = document.getElementById('binops-op');
  const runBtn = document.getElementById('binops-run');
  const clearBtn = document.getElementById('binops-clear');
  const outputEl = document.getElementById('binops-output');

  function toBinStr(n) {
    return n.toString(2);
  }

  function run() {
    try {
      const a = parseInBase(aEl.value, 2);
      const b = parseInBase(bEl.value, 2);
      let res = 0n;
      if (opEl.value === 'add') {
        res = a + b;
      } else {
        res = a - b;
      }
      const column = binaryColumn(a, b, opEl.value);
      outputEl.textContent = [
        `A: ${toBinStr(a)} (${a.toString(10)})`,
        `B: ${toBinStr(b)} (${b.toString(10)})`,
        `${opEl.value === 'add' ? 'A + B' : 'A - B'} = ${toBinStr(res)} (${res.toString(10)})`, '', column
      ].join('\n');
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  function clear() {
    aEl.value = '';
    bEl.value = '';
    outputEl.textContent = 'Inserisci A e B, poi Calcola.';
  }

  runBtn.addEventListener('click', run);
  clearBtn.addEventListener('click', clear);
}

// ----- Complemento a 2 -----
function toComplement2(value, bits) {
  const max = (1n << BigInt(bits - 1)) - 1n;
  const min = -(1n << BigInt(bits - 1));
  if (value > max || value < min) throw new Error(`Fuori intervallo per ${bits} bit: da ${min} a ${max}`);
  if (value >= 0) {
    const bin = value.toString(2).padStart(bits, '0');
    return bin.slice(-bits);
  }
  const mod = (1n << BigInt(bits));
  const bin = (mod + value).toString(2).padStart(bits, '0');
  return bin.slice(-bits);
}

function fromComplement2(binStr, bits) {
  const clean = binStr.replace(/\s+/g, '');
  if (!clean.match(/^[01]+$/)) throw new Error('Inserisci solo bit 0/1.');
  if (clean.length > bits) throw new Error(`Inserisci al massimo ${bits} bit.`);
  const padded = clean.padStart(bits, clean[0]);
  const unsigned = BigInt('0b' + padded);
  const sign = padded[0] === '1';
  if (!sign) return unsigned;
  const mod = 1n << BigInt(bits);
  return unsigned - mod;
}

function initComplementTwo() {
  const decEl = document.getElementById('comp2-decimal');
  const bitsEl = document.getElementById('comp2-bits');
  const binEl = document.getElementById('comp2-binary');
  const encBtn = document.getElementById('comp2-encode');
  const decBtn = document.getElementById('comp2-decode');
  const outputEl = document.getElementById('comp2-output');

  function encode() {
    try {
      if (!decEl.value.trim()) throw new Error('Inserisci un numero intero.');
      const value = BigInt(decEl.value);
      const bits = Number(bitsEl.value);
      if (!Number.isInteger(bits) || bits < 2 || bits > 64) throw new Error('Scegli un numero intero di bit tra 2 e 64.');
      const bin = toComplement2(value, bits);
      const max = (1n << BigInt(bits - 1)) - 1n;
      const min = -(1n << BigInt(bits - 1));
      const steps = value < 0n ? `\nValore assoluto: ${(-value).toString(2).padStart(bits, '0')}\nInverti i bit e aggiungi 1.` : '';
      outputEl.textContent = `${value} su ${bits} bit → ${bin}\nIntervallo: [${min}, ${max}]${steps}`;
      binEl.value = bin;
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  function decode() {
    try {
      const bits = Number(bitsEl.value);
      if (!Number.isInteger(bits) || bits < 2 || bits > 64) throw new Error('Scegli un numero intero di bit tra 2 e 64.');
      const value = fromComplement2(binEl.value || '', bits);
      const max = (1n << BigInt(bits - 1)) - 1n;
      const min = -(1n << BigInt(bits - 1));
      outputEl.textContent = `${binEl.value.trim() || '(vuoto)'} su ${bits} bit → ${value}\nIntervallo: [${min}, ${max}]`;
      decEl.value = value.toString();
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  encBtn?.addEventListener('click', encode);
  decBtn?.addEventListener('click', decode);
}

// ----- IEEE 754 single -----
function floatToHex32(value) {
  const buffer = new ArrayBuffer(4);
  const view = new DataView(buffer);
  view.setFloat32(0, Number(value));
  const hex = Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hex;
}

function hexToFloat32(hexOrBin) {
  let clean = hexOrBin.replace(/\s+/g, '').replace(/^0x/i, '');
  if (clean.length === 32 && /^[01]+$/.test(clean)) {
    // convert binary to hex
    clean = parseInt(clean, 2).toString(16).padStart(8, '0');
  }
  if (!clean.match(/^[0-9a-fA-F]{8}$/)) throw new Error('Inserisci 8 cifre hex o 32 bit binari.');
  const buffer = new ArrayBuffer(4);
  const view = new DataView(buffer);
  for (let i = 0; i < 4; i += 1) {
    const byte = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    view.setUint8(i, byte);
  }
  return view.getFloat32(0);
}

function hexToBin(hex) {
  return hex
    .split('')
    .map((c) => parseInt(c, 16).toString(2).padStart(4, '0'))
    .join('');
}

function initIeee754() {
  const decEl = document.getElementById('ieee-decimal');
  const hexEl = document.getElementById('ieee-hex');
  const encBtn = document.getElementById('ieee-encode');
  const decBtn = document.getElementById('ieee-decode');
  const outputEl = document.getElementById('ieee-output');
  const bitsContainer = document.getElementById('ieee-bits');
  const bitToggles = [];

  function describeBits(hex) {
    const bin = hexToBin(hex).padStart(32, '0');
    const sign = bin.slice(0, 1);
    const exp = bin.slice(1, 9);
    const mant = bin.slice(9);
    const exponent = parseInt(exp, 2);
    const fraction = parseInt(mant, 2);
    let explanation;
    if (exponent === 255) explanation = fraction ? 'NaN: esponente tutto a 1 e frazione diversa da zero.' : `Infinito ${sign === '1' ? 'negativo' : 'positivo'}.`;
    else if (exponent === 0 && fraction === 0) explanation = `Zero ${sign === '1' ? 'negativo' : 'positivo'}.`;
    else if (exponent === 0) explanation = `Subnormale: (−1)^${sign} × (0 + ${fraction}/2²³) × 2⁻¹²⁶`;
    else explanation = `Esponente: ${exponent} − 127 = ${exponent - 127}\n(−1)^${sign} × (1 + ${fraction}/2²³) × 2^${exponent - 127}`;
    return `Segno: ${sign} | Esponente: ${exp} | Frazione: ${mant}\n${explanation}`;
  }

  function buildBitsUI() {
    if (!bitsContainer) return;
    const rows = {
      sign: { count: 1, node: bitsContainer.querySelector('[data-section="sign"]') },
      exp: { count: 8, node: bitsContainer.querySelector('[data-section="exp"]') },
      mant: { count: 23, node: bitsContainer.querySelector('[data-section="mant"]') }
    };
    Object.entries(rows).forEach(([key, cfg]) => {
      cfg.node.querySelectorAll('.bit-toggle').forEach((el) => el.remove());
      for (let i = 0; i < cfg.count; i += 1) {
        const span = document.createElement('button');
        span.type = 'button';
        span.className = 'bit-toggle';
        span.setAttribute('aria-label', `${key === 'sign' ? 'Segno' : key === 'exp' ? 'Esponente' : 'Frazione'}, bit ${i + 1}`);
        span.setAttribute('aria-pressed', 'false');
        span.dataset.section = key;
        span.dataset.index = i;
        span.textContent = '0';
        span.addEventListener('click', () => {
          const isOn = span.classList.toggle('on');
          span.textContent = isOn ? '1' : '0';
          span.setAttribute('aria-pressed', String(isOn));
          applyBits();
        });
        cfg.node.appendChild(span);
        bitToggles.push(span);
      }
    });
  }

  function setBitsFromBinary(bin) {
    const clean = bin.padStart(32, '0').slice(0, 32);
    bitToggles.forEach((toggle, idx) => {
      const bit = clean[idx] === '1';
      toggle.classList.toggle('on', bit);
      toggle.textContent = bit ? '1' : '0';
      toggle.setAttribute('aria-pressed', String(bit));
    });
  }

  function getBitsBinary() {
    return bitToggles.map((toggle) => (toggle.classList.contains('on') ? '1' : '0')).join('');
  }

  function encode() {
    try {
      if (!decEl.value.trim()) throw new Error('Inserisci un numero decimale.');
      const val = Number(decEl.value.replace(',', '.'));
      if (!Number.isFinite(val)) throw new Error('Inserisci un numero decimale valido.');
      const hex = floatToHex32(val);
      const represented = hexToFloat32(hex);
      outputEl.textContent = `${val} → 0x${hex}\nValore rappresentato: ${represented}\nDifferenza: ${represented - val}\n${describeBits(hex)}`;
      hexEl.value = hex;
      setBitsFromBinary(hexToBin(hex));
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  function decode() {
    try {
      const val = hexToFloat32(hexEl.value);
      const input = hexEl.value.replace(/\s+/g, '').replace(/^0x/i, '');
      const hex = input.length === 32 ? parseInt(input, 2).toString(16).padStart(8, '0') : input.toLowerCase();
      outputEl.textContent = `${hexEl.value.trim()} -> ${hexToBin(hex)}\n${describeBits(hex)}\nValore: ${val}`;
      decEl.value = Object.is(val, -0) ? '-0' : String(val);
      setBitsFromBinary(hexToBin(hex));
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  function applyBits() {
    try {
      const bin = getBitsBinary();
      const hex = parseInt(bin, 2).toString(16).padStart(8, '0');
      hexEl.value = hex;
      const val = hexToFloat32(hex);
      decEl.value = Object.is(val, -0) ? '-0' : String(val);
      outputEl.textContent = `${bin}\n${describeBits(hex)}\nValore: ${val}`;
    } catch (err) {
      outputEl.textContent = err.message;
    }
  }

  buildBitsUI();
  encBtn?.addEventListener('click', encode);
  decBtn?.addEventListener('click', decode);
}

// ----- Atlante e selettore colori -----
function initColors() {
  const names = `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(' ');
  const grid = document.querySelector('#color-grid');
  const search = document.querySelector('#color-search');
  const picker = document.querySelector('#color-picker');
  const hexInput = document.querySelector('#color-hex');
  const rgbOutput = document.querySelector('#color-rgb');
  const status = document.querySelector('#color-copy-status');
  const probe = document.createElement('span');
  const cards = document.createDocumentFragment();
  document.body.append(probe);

  function setColor(hex) {
    const value = hex.toUpperCase();
    picker.value = value;
    hexInput.value = value;
    hexInput.setCustomValidity('');
    hexInput.removeAttribute('aria-invalid');
    const parts = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
    rgbOutput.textContent = `rgb(${parts.join(', ')})`;
    status.textContent = '';
  }

  const colors = names.map((name) => {
    probe.style.color = name;
    const rgb = getComputedStyle(probe).color.match(/\d+/g).slice(0, 3);
    const hex = '#' + rgb.map((value) => Number(value).toString(16).padStart(2, '0')).join('');
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'color-card';
    card.setAttribute('aria-label', `Seleziona ${name}, ${hex}`);
    const swatch = document.createElement('span');
    swatch.className = 'color-swatch';
    swatch.style.backgroundColor = name;
    const label = document.createElement('strong');
    label.textContent = name;
    const value = document.createElement('span');
    value.className = 'tiny';
    value.textContent = hex.toUpperCase();
    card.append(swatch, label, value);
    card.addEventListener('click', () => setColor(hex));
    cards.append(card);
    return { name, hex, card };
  });
  probe.remove();
  grid.append(cards);

  function filterColors() {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    colors.forEach(({ name, hex, card }) => {
      const matches = name.includes(query) || hex.includes(query);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    document.querySelector('#color-count').textContent = `${visible} ${visible === 1 ? 'colore' : 'colori'}`;
    document.querySelector('#color-empty').hidden = visible !== 0;
  }
  picker.addEventListener('input', () => setColor(picker.value));
  hexInput.addEventListener('input', () => {
    let hex = hexInput.value.trim();
    if (/^#?[0-9a-f]{3}$/i.test(hex)) {
      hex = hex.replace('#', '').split('').map((digit) => digit + digit).join('');
    } else if (/^#?[0-9a-f]{6}$/i.test(hex)) {
      hex = hex.replace('#', '');
    } else {
      hexInput.setCustomValidity('Inserisci un valore HEX valido.');
      hexInput.setAttribute('aria-invalid', 'true');
      return;
    }
    // Mantieni il testo digitato mentre si scrive; normalizzalo alla perdita del focus.
    const typed = hexInput.value;
    setColor('#' + hex);
    hexInput.value = typed;
  });
  hexInput.addEventListener('blur', () => {
    if (hexInput.validity.valid) hexInput.value = picker.value.toUpperCase();
  });
  document.querySelector('#color-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(picker.value.toUpperCase());
      status.textContent = 'Valore HEX copiato.';
    } catch (error) {
      status.textContent = 'Impossibile copiare automaticamente: seleziona e copia il valore HEX.';
    }
  });
  search.addEventListener('input', filterColors);
  setColor(picker.value);
  filterColors();
}

// ----- Uso offline -----
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    const status = document.getElementById('offline-status');
    status.hidden = false;
    status.textContent = 'Strumenti disponibili anche offline su questo dispositivo.';
  }).catch((error) => console.warn('Servizio offline non disponibile:', error));
}

// ----- Init -----
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initExhaustiveDraw();
  initClassManager();
  initTargetedDraw();
  initGroupGenerator();
  initGradeConverter();
  initFormConverter();
  initTimer();
  initAverageCalculator();
  initBaseConverter();
  initBinOps();
  initComplementTwo();
  initIeee754();
  initColors();
  registerServiceWorker();
  activatePage('studenti');
});

// Carica gli annunci solo sul sito pubblicato e dopo il caricamento iniziale.
if (location.protocol === 'https:' || location.protocol === 'http:') {
  window.addEventListener('load', () => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6244956152734111';
    document.head.append(script);
  }, { once: true });
}
