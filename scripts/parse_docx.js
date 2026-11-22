const fs = require('fs');
const path = require('path');

const docXmlPath = path.resolve('docs/official/docx_extracted/word/document.xml');

if (!fs.existsSync(docXmlPath)) {
  console.log('document.xml not found yet');
  process.exit(1);
}

const content = fs.readFileSync(docXmlPath, 'utf-8');

// Simple XML parser to extract paragraphs and headings
// Match <w:p>...</w:p>
const pRegex = /<w:p[\s>](.*?)<\/w:p>/gs;
let match;
const paragraphs = [];

while ((match = pRegex.exec(content)) !== null) {
  const pContent = match[1];
  
  // Extract style
  let style = '';
  const styleMatch = pContent.match(/<w:pStyle\s+w:val="([^"]+)"/);
  if (styleMatch) {
    style = styleMatch[1];
  }
  
  // Extract text runs <w:t>...</w:t> or <w:t xml:space="preserve">...</w:t>
  const tRegex = /<w:t[\s>][^>]*>(.*?)<\/w:t>/gs;
  let tMatch;
  let text = '';
  while ((tMatch = tRegex.exec(pContent)) !== null) {
    text += tMatch[1];
  }
  
  if (text.trim().length > 0) {
    paragraphs.push({ style, text });
  }
}

console.log(`Total non-empty paragraphs: ${paragraphs.length}`);

// Write parsed paragraphs as text for easy reading
fs.writeFileSync(
  path.resolve('docs/official/parsed_document.json'),
  JSON.stringify(paragraphs, null, 2),
  'utf-8'
);

const plainText = paragraphs.map(p => (p.style ? `[${p.style}] ` : '') + p.text).join('\n\n');
fs.writeFileSync(
  path.resolve('docs/official/parsed_document.txt'),
  plainText,
  'utf-8'
);

console.log('Saved to docs/official/parsed_document.txt');

