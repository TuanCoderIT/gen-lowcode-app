const fs = require('fs');
const path = require('path');

const docXmlPath = path.resolve('docs/official/docx_extracted/word/document.xml');
const xml = fs.readFileSync(docXmlPath, 'utf-8');

// Use regex to find all <w:p> and within each <w:p>, find all text
// In Word XML, <w:p> can contain <w:r> which contains <w:t>...</w:t>
// Also <w:hyperlink> can contain <w:r><w:t>
// Also <w:pPr> contains <w:pStyle w:val="..."/>

function extractParagraphs(xmlString) {
  const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
  const result = [];
  let m;

  while ((m = pRegex.exec(xmlString)) !== null) {
    const pBody = m[1];

    // Get style
    let style = '';
    const styleM = pBody.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
    if (styleM) style = styleM[1];

    // Get all text nodes <w:t ...>text</w:t> or <w:t>text</w:t>
    const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
    let tM;
    let fullText = '';
    while ((tM = tRegex.exec(pBody)) !== null) {
      fullText += tM[1];
    }

    // decode basic xml entities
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
console.log('Total extracted paragraphs:', paras.length);

// Also look for tables
const tblRegex = /<w:tbl\b[^>]*>(.*?)<\/w:tbl>/gs;
let tblCount = 0;
while (tblRegex.exec(xml) !== null) tblCount++;
console.log('Total tables:', tblCount);

const lines = paras.map((p, idx) => `[${idx + 1}] [${p.style || 'None'}] ${p.text}`);
fs.writeFileSync(path.resolve('docs/official/full_extracted_paras.txt'), lines.join('\n'), 'utf-8');
console.log('Saved to full_extracted_paras.txt');

