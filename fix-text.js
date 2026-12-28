// Run from your Try-Tech folder:  node fix-text.js
const fs = require('fs');
let code = fs.readFileSync('app.js', 'utf8');
const changes = [
  ['card text', 'Course content is waiting to be added.', 'Open to read or add first-year notes.'],
  ['privacy 1', 'only the username entered', 'only the first name entered'],
  ['privacy 2', 'Your username is saved', 'Your first name is saved']
];
for (const [label, find, replace] of changes) {
  const count = code.split(find).length - 1;
  if (count !== 1) {
    console.error(`STOPPED at "${label}": expected 1 match, found ${count}. Nothing was changed.`);
    process.exit(1);
  }
  code = code.replace(find, () => replace);
}
fs.copyFileSync('app.js', 'app.before-fix-text.js');
fs.writeFileSync('app.js', code);
console.log('Done. Your old file is saved as app.before-fix-text.js');
