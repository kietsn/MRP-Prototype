/* The site is already plain HTML, CSS and JS. Validate the deployable folder. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dist = path.resolve(__dirname, '../dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
for (const entry of fs.readdirSync(dist)) {
  if (entry.endsWith('.js')) new vm.Script(fs.readFileSync(path.join(dist, entry), 'utf8'), {filename: entry});
}
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (!/^(https?:|data:)/.test(match[1]) && !fs.existsSync(path.join(dist, match[1]))) throw new Error('Missing page asset: ' + match[1]);
}
for (const file of ['QUICK_WALKTHROUGH.md', 'data/Dataset1.csv', 'data/Dataset2.csv', 'data/Team3_Dataset_Comparison.xlsx', 'data/Scenario_Reproduction.zip']) {
  if (!fs.existsSync(path.join(dist, file))) throw new Error('Missing download: ' + file);
}
console.log('Build verified: dist/ contains the complete static application. No dependencies or bundling required.');
