// Registry shared by all question files.
// Each data/*.js file calls registerBank({...}) with its questions.
//
// Question format:
//   { type: "One word" | "Statement type" | "Matching" | "Odd one out" | "Year" | ...,
//     q: "question text (use \n for new lines)",
//     options: [4 strings],
//     a: index (0-3) of the correct option,
//     why: "short explanation shown on the result page",
//     topic: "sub-heading in the notes" }

const SUBJECTS = [
  { id: "geography", title: "Geography", icon: "🗺️", description: "Physical geography of India" },
  { id: "history",   title: "History",   icon: "📜", description: "Modern Indian history" }
];

const BANKS = [];
function registerBank(bank) { BANKS.push(bank); }
