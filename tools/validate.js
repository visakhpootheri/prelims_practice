// Sanity check for question banks: run `node tools/validate.js`
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dataDir = path.join(__dirname, '..', 'data');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dataDir, 'banks.js'), 'utf8'), ctx);
for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.js') && f !== 'banks.js')) {
  vm.runInContext(fs.readFileSync(path.join(dataDir, f), 'utf8'), ctx, { filename: f });
}

const BANKS = vm.runInContext('BANKS', ctx);

let errors = 0, total = 0;
for (const bank of BANKS) {
  const seen = new Set();
  bank.questions.forEach((q, i) => {
    total++;
    const tag = `[${bank.id} #${i + 1}]`;
    if (!q.q || !q.type || !q.why) { console.log(tag, 'missing q/type/why'); errors++; }
    if (!Array.isArray(q.options) || q.options.length !== 4) { console.log(tag, 'needs exactly 4 options'); errors++; }
    if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) { console.log(tag, 'bad answer index', q.a); errors++; }
    if (new Set(q.options).size !== 4) { console.log(tag, 'duplicate options'); errors++; }
    // Same stem is fine (e.g. "Which pair is INCORRECTLY matched?") as long as the options differ.
    const key = q.q + '|' + (q.options || []).join('|');
    if (seen.has(key)) { console.log(tag, 'duplicate question (same text and options)'); errors++; }
    seen.add(key);
  });
  console.log(`${bank.subject.padEnd(10)} ${bank.title.padEnd(36)} ${bank.questions.length} questions`);
}
console.log(`\nTotal: ${total} questions, ${errors} error(s)`);
process.exit(errors ? 1 : 0);
