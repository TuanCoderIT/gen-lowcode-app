const { execSync } = require('child_process');
const fs = require('path');
const fsp = require('fs');

const testSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <rect width="800" height="450" fill="#ffffff" stroke="#d1d5db" stroke-width="2"/>
  <rect x="40" y="40" width="720" height="60" rx="8" fill="#f3f4f6" stroke="#e5e7eb"/>
  <rect x="60" y="60" width="200" height="20" rx="4" fill="#9ca3af"/>
  <circle cx="50" cy="50" r="16" fill="#111827"/>
  <text x="50" y="56" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">1</text>
</svg>`;

fsp.writeFileSync('docs/official/test.svg', testSvg);

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const htmlWrapper = `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:#fff;"><img src="test.svg" style="width:800px;height:450px;display:block;"/></body></html>`;
fsp.writeFileSync('docs/official/test.html', htmlWrapper);

const cwd = process.cwd().replace(/\\/g, '/');
const cmd = `"${edgePath}" --headless --disable-gpu --screenshot="${cwd}/docs/official/test.png" --window-size=800,450 "file:///${cwd}/docs/official/test.html"`;
console.log('Running cmd...');
execSync(cmd);
console.log('Result test.png size:', fsp.statSync('docs/official/test.png').size);

