const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const extractedDir = path.resolve('docs/official/docx_extracted');
const testZip = path.resolve('docs/official/test_output.zip');
const testDocx = path.resolve('docs/official/test_output.docx');

if (fs.existsSync(testZip)) fs.unlinkSync(testZip);
if (fs.existsSync(testDocx)) fs.unlinkSync(testDocx);

// Test powershell script with zip and rename
const script = `
$src = '${extractedDir}\\*'
$zip = '${testZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Rename-Item -Path $zip -NewName '${path.basename(testDocx)}' -Force
`;

fs.writeFileSync(path.resolve('scripts/pack.ps1'), script, 'utf-8');
execSync('powershell -ExecutionPolicy Bypass -File scripts/pack.ps1');

console.log('Result:', fs.existsSync(testDocx), 'Size:', fs.existsSync(testDocx) ? fs.statSync(testDocx).size : 0);

