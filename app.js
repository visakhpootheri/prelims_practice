// Flow: Home (subjects) -> Topics -> Quiz -> Result.
// One option per question, Prev/Next navigation, submit any time.
// 1 mark per correct answer, no negative marking.

const $ = id => document.getElementById(id);
const LETTERS = 'ABCD';
const SCREENS = ['home', 'topics', 'reader', 'quiz', 'result'];

let currentBank = null;  // bank object from data/*.js
let idx = 0;             // current question index
let answers = {};        // { questionIndex: selectedOptionIndex }  (index into the DISPLAYED order)
let order = [];          // order[qi] = array mapping displayed position -> original option index

// Shuffle option order so the correct answer isn't always in the same slot.
// Chronology / "arrange" questions are left as-is since every option is a full sequence anyway,
// but shuffling them is harmless too, so we shuffle everything.
function shuffled(n) {
  const a = [...Array(n).keys()];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const optionText = (qi, pos) => currentBank.questions[qi].options[order[qi][pos]];
const isCorrect = (qi, pos) => order[qi][pos] === currentBank.questions[qi].a;
const correctPos = qi => order[qi].indexOf(currentBank.questions[qi].a);

function show(screen, crumb) {
  SCREENS.forEach(s => $(s).classList.toggle('hidden', s !== screen));
  $('crumb').textContent = crumb;
  window.scrollTo(0, 0);
}

// ---------- Home ----------
function renderHome() {
  const box = $('subjectList');
  box.innerHTML = '';
  SUBJECTS.forEach(s => {
    const banks = BANKS.filter(b => b.subject === s.id);
    const total = banks.reduce((n, b) => n + b.questions.length, 0);
    const card = document.createElement('button');
    card.className = 'subject';
    card.innerHTML = `<span class="icon"></span><b></b><span class="muted"></span><span class="muted small"></span>`;
    card.children[0].textContent = s.icon;
    card.children[1].textContent = s.title;
    card.children[2].textContent = s.description;
    card.children[3].textContent = `${banks.length} topic${banks.length === 1 ? '' : 's'} • ${total} questions`;
    card.onclick = () => openSubject(s.id);
    box.appendChild(card);
  });
}

function goHome() { show('home', 'Home'); }

// ---------- Topics ----------
function openSubject(subjectId) {
  const subject = SUBJECTS.find(s => s.id === subjectId);
  $('subjectTitle').textContent = `${subject.icon} ${subject.title}`;
  const box = $('topicList');
  box.innerHTML = '';
  BANKS.filter(b => b.subject === subjectId).forEach(b => {
    const item = document.createElement('div');
    item.className = 'topicitem';
    item.innerHTML =
      `<div class="topicinfo"><b></b><div class="muted small"></div></div>` +
      `<div class="topicbtns"><button class="read">📖 Read notes</button><button class="primary quiz">Start quiz</button></div>`;
    item.querySelector('b').textContent = b.title;
    item.querySelector('.small').textContent = `${b.questions.length} questions • Source: ${b.source}`;
    item.querySelector('.read').onclick = () => openReader(b);
    item.querySelector('.quiz').onclick = () => startQuiz(b);
    box.appendChild(item);
  });
  show('topics', subject.title);
}

// ---------- Quiz ----------
function startQuiz(bank) {
  currentBank = bank;
  idx = 0;
  answers = {};
  order = bank.questions.map(q => shuffled(q.options.length));
  render();
  show('quiz', bank.title);
}

function render() {
  const qs = currentBank.questions;
  const q = qs[idx];
  const total = qs.length;

  $('qnum').textContent = `Question ${idx + 1} of ${total}`;
  $('answered').textContent = `${Object.keys(answers).length} answered`;
  $('bar').style.width = ((idx + 1) / total * 100) + '%';
  $('qtype').textContent = q.type;
  $('qtopic').textContent = q.topic || '';
  $('question').textContent = q.q;

  const box = $('options');
  box.innerHTML = '';
  q.options.forEach((_, i) => {
    const b = document.createElement('button');
    b.className = 'option' + (answers[idx] === i ? ' selected' : '');
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = LETTERS[i] + '.';
    const label = document.createElement('span');
    label.textContent = optionText(idx, i);
    b.append(letter, label);
    b.onclick = () => { answers[idx] = i; render(); };
    box.appendChild(b);
  });

  $('prev').disabled = idx === 0;
  $('next').disabled = idx === total - 1;
}

function prevQuestion() { if (idx > 0) { idx--; render(); } }
function nextQuestion() { if (idx < currentBank.questions.length - 1) { idx++; render(); } }

// ---------- Result ----------
function submitQuiz() {
  const total = currentBank.questions.length;
  const unanswered = total - Object.keys(answers).length;
  if (unanswered > 0) {
    $('modalText').textContent =
      `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'} out of ${total}. ` +
      `Unanswered questions score 0.`;
    $('modal').classList.remove('hidden');
    return;
  }
  finishQuiz();
}

function closeModal() { $('modal').classList.add('hidden'); }
function confirmSubmit() { closeModal(); finishQuiz(); }

function finishQuiz() {
  const qs = currentBank.questions;
  const total = qs.length;

  let correct = 0, skipped = 0;
  const wrong = [];
  qs.forEach((q, i) => {
    const a = answers[i];
    if (a === undefined) skipped++;
    else if (isCorrect(i, a)) correct++;
    else wrong.push({ n: i + 1, q, a, qi: i });
  });

  $('resultTopic').textContent = `RESULT • ${currentBank.title}`;
  $('scoreLine').textContent = `You scored ${correct} / ${total}`;
  $('statCorrect').textContent = correct;
  $('statWrong').textContent = wrong.length;
  $('statSkipped').textContent = skipped;
  $('wrongHeading').textContent = wrong.length
    ? `Questions you answered wrong (${wrong.length})`
    : 'No wrong answers. Well done!';

  const list = $('wrongList');
  list.innerHTML = '';
  wrong.forEach(({ n, q, a, qi }) => {
    const item = document.createElement('div');
    item.className = 'wrongitem';

    const title = document.createElement('b');
    title.textContent = `Q${n}. ${q.q}`;

    const your = document.createElement('div');
    your.className = 'your';
    your.textContent = `Your answer: ${LETTERS[a]}. ${optionText(qi, a)}`;

    const right = document.createElement('div');
    right.className = 'correct';
    right.textContent = `Correct answer: ${LETTERS[correctPos(qi)]}. ${q.options[q.a]}`;

    const why = document.createElement('div');
    why.className = 'muted';
    why.textContent = q.why;

    item.append(title, your, right, why);
    list.appendChild(item);
  });

  show('result', currentBank.title);
}

function restart() { startQuiz(currentBank); }

// ---------- PDF reader (PDF.js, continuous scroll) ----------
// All pages are laid out vertically with their final size; each page's canvas
// is only drawn when it scrolls near the viewport (IntersectionObserver).
const reader = { doc: null, url: null, scale: 1, fit: true, observer: null, slots: [], token: 0 };

// File names contain spaces and "#", so encode each path segment.
const pdfUrl = p => p.split('/').map(encodeURIComponent).join('/');

async function openReader(bank) {
  currentBank = bank;
  const url = pdfUrl(bank.pdf);
  $('readerTitle').textContent = bank.title;
  $('readerDownload').href = url;
  show('reader', `${bank.title} • Notes`);

  if (reader.url === url && reader.doc) return;   // already loaded; keep scroll position

  reader.doc = null; reader.url = url;
  $('pages').innerHTML = '';
  $('pgTotal').textContent = '–';
  $('pgCurrent').textContent = '1';
  $('readerStatus').textContent = 'Loading PDF…';
  try {
    if (!window.pdfjsLib) await waitFor(() => window.pdfjsLib, 8000);
    reader.doc = await window.pdfjsLib.getDocument(url).promise;
    $('pgTotal').textContent = reader.doc.numPages;
    $('readerStatus').textContent = '';
    await layoutPages();
  } catch (e) {
    $('readerStatus').textContent = 'Could not load the PDF in the page. Use "Open original PDF" above.';
    console.error(e);
  }
}

function waitFor(test, ms) {
  return new Promise((ok, fail) => {
    const t0 = Date.now();
    (function poll() {
      if (test()) return ok();
      if (Date.now() - t0 > ms) return fail(new Error('PDF.js did not load'));
      setTimeout(poll, 50);
    })();
  });
}

// Create one placeholder per page sized to the current scale, then observe them.
async function layoutPages() {
  const doc = reader.doc;
  const container = $('pages');
  const token = ++reader.token;              // cancels renders from an older layout

  if (reader.observer) reader.observer.disconnect();
  container.innerHTML = '';
  reader.slots = [];

  const first = await doc.getPage(1);
  const base = first.getViewport({ scale: 1 });
  if (reader.fit) reader.scale = Math.max(0.3, (container.clientWidth - 16) / base.width);
  $('zoomLabel').textContent = Math.round(reader.scale * 100) + '%';

  for (let n = 1; n <= doc.numPages; n++) {
    const slot = document.createElement('div');
    slot.className = 'page-slot';
    slot.dataset.page = n;
    // Assume pages share the first page's size for layout; corrected on render.
    slot.style.width = Math.floor(base.width * reader.scale) + 'px';
    slot.style.height = Math.floor(base.height * reader.scale) + 'px';
    container.appendChild(slot);
    reader.slots.push(slot);
  }

  reader.observer = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const slot = en.target;
      if (en.isIntersecting) {
        if (!slot.dataset.rendered) renderSlot(slot, token);
      }
    });
    updateCurrentPage();
  }, { root: null, rootMargin: '600px 0px', threshold: 0 });
  reader.slots.forEach(s => reader.observer.observe(s));
}

async function renderSlot(slot, token) {
  slot.dataset.rendered = '1';
  const n = +slot.dataset.page;
  const page = await reader.doc.getPage(n);
  if (token !== reader.token) return;

  const dpr = window.devicePixelRatio || 1;
  const vp = page.getViewport({ scale: reader.scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(vp.width * dpr);
  canvas.height = Math.floor(vp.height * dpr);
  canvas.style.width = Math.floor(vp.width) + 'px';
  canvas.style.height = Math.floor(vp.height) + 'px';
  slot.style.width = canvas.style.width;
  slot.style.height = canvas.style.height;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  if (token !== reader.token) return;
  slot.replaceChildren(canvas);
}

// Page indicator = the slot nearest the vertical centre of the viewport.
function updateCurrentPage() {
  if (!reader.slots.length) return;
  const mid = window.innerHeight / 2;
  let best = reader.slots[0], bestDist = Infinity;
  for (const s of reader.slots) {
    const r = s.getBoundingClientRect();
    const d = Math.abs((r.top + r.bottom) / 2 - mid);
    if (d < bestDist) { bestDist = d; best = s; }
  }
  $('pgCurrent').textContent = best.dataset.page;
}

function readerZoom(delta) {
  if (!reader.doc) return;
  reader.fit = false;
  reader.scale = Math.min(4, Math.max(0.3, reader.scale + delta));
  rezoomKeepingPage();
}
function readerFit() { if (!reader.doc) return; reader.fit = true; rezoomKeepingPage(); }
function readerTop() { $('pages').scrollIntoView({ block: 'start', behavior: 'smooth' }); }

async function rezoomKeepingPage() {
  const current = +$('pgCurrent').textContent || 1;
  await layoutPages();
  const slot = reader.slots[current - 1];
  if (slot) slot.scrollIntoView({ block: 'start' });
}

let resizeTimer;
window.addEventListener('resize', () => {
  if (!reader.doc || !reader.fit || $('reader').classList.contains('hidden')) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(rezoomKeepingPage, 200);
});
window.addEventListener('scroll', () => {
  if (reader.doc && !$('reader').classList.contains('hidden')) updateCurrentPage();
}, { passive: true });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('modal').classList.contains('hidden')) closeModal();
});

renderHome();
goHome();
