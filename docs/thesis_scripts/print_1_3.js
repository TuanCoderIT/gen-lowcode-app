const fs = require('fs');
const path = require('path');

const tempDir = path.resolve('docs/official/inspect_ch1');
const xml = fs.readFileSync(path.join(tempDir, 'word/document.xml'), 'utf-8');

const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
let m;
let count = 0;
while ((m = pRegex.exec(xml)) !== null) {
  if (m.index < 117000 || m.index > 132000) continue;
  const pBody = m[1];
  const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
  let tM;
  let text = '';
  while ((tM = tRegex.exec(pBody)) !== null) text += tM[1];

  let style = '';
  const styleM = pBody.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
  if (styleM) style = styleM[1];

  console.log(`[${++count}] [${style}] ${text}`);
}

