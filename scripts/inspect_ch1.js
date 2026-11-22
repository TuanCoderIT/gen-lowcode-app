const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');
const tempDir = path.resolve('docs/official/inspect_ch1');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
execSync(`tar -xf "${targetDocx}" -C "${tempDir}"`);

const xml = fs.readFileSync(path.join(tempDir, 'word/document.xml'), 'utf-8');
const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
let m;
let found = false;
let count = 0;
while ((m = pRegex.exec(xml)) !== null) {
  if (m.index < 60000) continue; // skip TOC
  const pBody = m[1];
  const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
  let tM;
  let text = '';
  while ((tM = tRegex.exec(pBody)) !== null) text += tM[1];

  let style = '';
  const styleM = pBody.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
  if (styleM) style = styleM[1];

  if (text.includes('CHƯƠNG 1.') || count > 0) {
    count++;
    console.log(`[${count}] [${style}] pos:${m.index} -> ${text}`);
    if (text.includes('CHƯƠNG 2.')) break;
  }
}

