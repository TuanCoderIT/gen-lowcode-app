const fs = require('fs');

const stylesXml = fs.readFileSync('docs/official/docx_extracted/word/styles.xml', 'utf-8');
const matchNorm = stylesXml.match(/<w:style\b[^>]*w:styleId="NormalWeb"[\s\S]*?<\/w:style>/);
if (matchNorm) console.log('NormalWeb style:\n', matchNorm[0]);
const matchH2 = stylesXml.match(/<w:style\b[^>]*w:styleId="Heading2"[\s\S]*?<\/w:style>/);
if (matchH2) console.log('Heading2 style:\n', matchH2[0]);
const matchH3 = stylesXml.match(/<w:style\b[^>]*w:styleId="Heading3"[\s\S]*?<\/w:style>/);
if (matchH3) console.log('Heading3 style:\n', matchH3[0]);

