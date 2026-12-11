/*
 * Copies data/mock-data.json into data/mock-data.js so the app also works
 * when index.html is opened directly from disk (file://), where browsers
 * block fetch() of local JSON.
 *
 * Run after editing the JSON:   node tools/sync-data.js
 */
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'data', 'mock-data.json');
const out = path.join(__dirname, '..', 'data', 'mock-data.js');

const data = JSON.parse(fs.readFileSync(src, 'utf8')); // validates the JSON
fs.writeFileSync(out,
  '/* AUTO-GENERATED from mock-data.json by tools/sync-data.js — edit the JSON, not this file. */\n' +
  'window.MOCK_DATA = ' + JSON.stringify(data, null, 2) + ';\n');
console.log('Wrote ' + path.relative(process.cwd(), out));
