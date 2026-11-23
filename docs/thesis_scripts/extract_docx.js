const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const docxPath = path.resolve('docs/official/DATN_PhanQuocTuan.docx');
const outDir = path.resolve('docs/official/docx_extracted');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

try {
  execSync(`tar -xf "${docxPath}" -C "${outDir}"`);
  console.log('Extracted successfully to', outDir);
  const files = fs.readdirSync(outDir);
  console.log('Files:', files);
} catch (err) {
  console.error('Error extracting:', err);
}

