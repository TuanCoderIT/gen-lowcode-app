const fs = require('fs');
const path = require('path');

const docXmlPath = path.resolve('docs/official/verify_extracted/word/document.xml');
const xml = fs.readFileSync(docXmlPath, 'utf-8');

function extractParagraphs(xmlString) {
  const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
  const result = [];
  let m;

  while ((m = pRegex.exec(xmlString)) !== null) {
    const pBody = m[1];
    let style = '';
    const styleM = pBody.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
    if (styleM) style = styleM[1];

    const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
    let tM;
    let fullText = '';
    while ((tM = tRegex.exec(pBody)) !== null) {
      fullText += tM[1];
    }

    fullText = fullText
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");

    if (fullText.trim()) {
      result.push({ style, text: fullText });
    }
  }
  return result;
}

const paras = extractParagraphs(xml);
console.log('Total extracted paragraphs now:', paras.length);

const lines = paras.map((p, idx) => `[${idx + 1}] [${p.style || 'None'}] ${p.text}`);
fs.writeFileSync(path.resolve('docs/official/updated_extracted_paras.txt'), lines.join('\n'), 'utf-8');

// Print paras around 2.3
const sec23Start = paras.findIndex(p => p.text.includes('2.3. Thiết kế hệ thống') && p.style === 'Heading2');
console.log('Sec 2.3 starts at para index:', sec23Start);
for (let i = sec23Start; i < Math.min(paras.length, sec23Start + 35); i++) {
  console.log(`[${i + 1}] ${paras[i].text.substring(0, 100)}...`);
}

