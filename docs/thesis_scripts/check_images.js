const fs = require('fs');
const path = require('path');

const xml = fs.readFileSync('docs/official/inspect_ch1/word/document.xml', 'utf-8');
const rels = fs.readFileSync('docs/official/inspect_ch1/word/_rels/document.xml.rels', 'utf-8');

console.log('Rels:\n', rels);

// Search for r:embed
const matches = [...xml.matchAll(/r:embed="([^"]+)"/g)];
console.log('Found embeds:', matches.map(m => m[1]));

matches.forEach(m => {
  const idx = m.index;
  console.log('Embed:', m[1], 'Snippet:');
  console.log(xml.substring(Math.max(0, idx - 150), Math.min(xml.length, idx + 250)));
});

