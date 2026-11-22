const fs = require('fs');
const xml = fs.readFileSync('docs/official/build_thesis/word/document.xml', 'utf-8');
const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
let m, count = 0;
while ((m = pRegex.exec(xml)) !== null) {
  if (m.index < 60000) continue;
  const pBody = m[1];
  const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
  let tM, text = '';
  while ((tM = tRegex.exec(pBody)) !== null) text += tM[1];
  let style = '';
  const styleM = pBody.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
  if (styleM) style = styleM[1];
  if (text.includes('CHƯƠNG 1.') || count > 0) {
    count++;
    console.log(`[${count}] [${style}] ${text}`);
    if (text.includes('CHƯƠNG 2.')) break;
  }
}

