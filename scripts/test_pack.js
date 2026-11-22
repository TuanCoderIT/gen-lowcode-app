const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Test repacking docx_extracted into a test docx
const extractedDir = path.resolve('docs/official/docx_extracted');
const testDocx = path.resolve('docs/official/test_output.docx');

// In Windows, tar can create zip files: tar -a -cf output.zip *
try {
  if (fs.existsSync(testDocx)) fs.unlinkSync(testDocx);
  
  // Using powershell Compress-Archive or tar
  const cmd = `powershell -Command "Set-Location '${extractedDir}'; Compress-Archive -Path '*' -DestinationPath '${testDocx}' -Force"`;
  execSync(cmd);
  console.log('Compress-Archive success:', fs.existsSync(testDocx), 'Size:', fs.statSync(testDocx).size);
} catch (e) {
  console.error('Compress-Archive failed:', e.message);
}

