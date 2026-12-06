// Runs app.js against a tiny DOM stub to catch runtime errors: node tools/smoke.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');

const els = {};
const mk = () => ({
  _hidden: false,
  classList: {
    toggle() {},
    add(c) { if (c === 'hidden') this._p._hidden = true; },
    remove(c) { if (c === 'hidden') this._p._hidden = false; },
    contains(c) { return c === 'hidden' && this._p._hidden; }
  },
  style: {}, disabled: false,
  _html: '', _t: '', children: [],
  set innerHTML(v) { this._html = v; this.children = [mk(), mk(), mk(), mk()]; },
  get innerHTML() { return this._html; },
  set textContent(v) { this._t = v; }, get textContent() { return this._t; },
  appendChild() {}, append() {}, querySelector() { return mk(); }
});
const el = () => { const e = mk(); e.classList._p = e; return e; };
const ctx = {
  document: { getElementById: id => els[id] || (els[id] = el()), createElement: () => el(), addEventListener() {} },
  window: { scrollTo() {}, addEventListener() {} }, console, setTimeout, Date
};
vm.createContext(ctx);
const files = ['data/banks.js', 'data/geo_location_of_india.js', 'data/geo_northern_mountains.js',
  'data/his_establishment_of_british.js', 'data/his_first_war_of_independence.js', 'app.js'];
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });

vm.runInContext(`
  openSubject("history");
  startQuiz(BANKS[3]);
  answers[0] = correctPos(0);               // correct (in displayed order)
  answers[1] = (correctPos(1) + 1) % 4;     // wrong
  nextQuestion(); prevQuestion();
  submitQuiz();   // should open the modal, not finish
`, ctx);
if (els.modal._hidden !== false) throw new Error('modal did not open for incomplete quiz');
if (els.scoreLine) throw new Error('quiz finished without confirmation');
console.log('modal shown |', els.modalText._t);
vm.runInContext('closeModal();', ctx);
if (els.modal._hidden !== true) throw new Error('closeModal did not hide modal');
vm.runInContext('submitQuiz(); confirmSubmit();', ctx);
if (els.modal._hidden !== true) throw new Error('modal still open after confirm');
console.log('flow OK |', els.scoreLine._t, '| wrong:', els.statWrong._t, '| skipped:', els.statSkipped._t, '|', els.wrongHeading._t);
vm.runInContext('restart(); goHome();', ctx);
console.log('restart/home OK');
