import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function encode6bit(b) {
  if (b < 10) return String.fromCharCode(48 + b);
  b -= 10;
  if (b < 26) return String.fromCharCode(65 + b);
  b -= 26;
  if (b < 26) return String.fromCharCode(97 + b);
  b -= 26;
  if (b === 0) return '-';
  if (b === 1) return '_';
  return '?';
}

function append3bytes(b1, b2, b3) {
  return (
    encode6bit((b1 >> 2) & 0x3f) +
    encode6bit((((b1 & 0x3) << 4) | (b2 >> 4)) & 0x3f) +
    encode6bit((((b2 & 0xf) << 2) | (b3 >> 6)) & 0x3f) +
    encode6bit(b3 & 0x3f)
  );
}

function encode64(data) {
  let r = '';
  for (let i = 0; i < data.length; i += 3) {
    if (i + 2 === data.length) {
      r += append3bytes(data[i], data[i + 1], 0);
    } else if (i + 1 === data.length) {
      r += append3bytes(data[i], 0, 0);
    } else {
      r += append3bytes(data[i], data[i + 1], data[i + 2]);
    }
  }
  return r;
}

function encodePlantUML(pumlText) {
  const deflated = zlib.deflateRawSync(Buffer.from(pumlText, 'utf8'), { level: 9 });
  return encode64(deflated);
}

const pumlPath = path.join('docs', 'diagrams', 'use_cases', 'usecase_tong_quan.puml');
const outPng = path.join('docs', 'diagrams', 'use_cases', 'out', 'usecase_tong_quan.png');
const content = fs.readFileSync(pumlPath, 'utf8');
const encoded = encodePlantUML(content);

console.log('Sending request to PlantUML server...');
const res = await fetch('https://www.plantuml.com/plantuml/png/' + encoded);
if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${res.statusText}`);
}
const buf = Buffer.from(await res.arrayBuffer());
fs.writeFileSync(outPng, buf);
console.log('Saved rendered diagram to:', outPng, 'Size:', buf.length, 'bytes');

// Check dimensions
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
console.log(`Image dimensions: ${width}x${height} px`);

