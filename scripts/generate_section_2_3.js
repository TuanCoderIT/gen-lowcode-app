const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function makePara(text, options = {}) {
  const {
    indent = 567, // firstLine in dxa
    align = 'both',
    spaceBefore = 120,
    spaceAfter = 120,
    line = 360,
    bold = false,
    italic = false,
    color = null,
    fontSize = 26, // 13pt
    fontName = 'Times New Roman'
  } = options;

  let rPr = `<w:rFonts w:ascii="${fontName}" w:eastAsia="${fontName}" w:hAnsi="${fontName}" w:cs="${fontName}"/>`;
  if (bold) rPr += '<w:b/><w:bCs/>';
  if (italic) rPr += '<w:i/><w:iCs/>';
  if (color) rPr += `<w:color w:val="${color}"/>`;
  rPr += `<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/>`;

  let indTag = '';
  if (indent > 0) {
    indTag = `<w:ind w:firstLine="${indent}"/>`;
  } else if (options.leftIndent) {
    indTag = `<w:ind w:left="${options.leftIndent}" w:hanging="${options.hanging || 0}"/>`;
  }

  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}" w:line="${line}" w:lineRule="auto"/>
    ${indTag}
    <w:jc w:val="${align}"/>
    <w:rPr>
      ${rPr}
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      ${rPr}
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

function makeBullet(title, desc) {
  const rPrTitle = `
    <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
    <w:b/><w:bCs/>
    <w:sz w:val="26"/><w:szCs w:val="26"/>
  `;
  const rPrDesc = `
    <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
    <w:sz w:val="26"/><w:szCs w:val="26"/>
  `;

  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="60" w:after="60" w:line="360" w:lineRule="auto"/>
    <w:ind w:left="567" w:hanging="283"/>
    <w:jc w:val="both"/>
    <w:rPr>${rPrDesc}</w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>${rPrTitle}</w:rPr>
    <w:t xml:space="preserve">- ${escapeXml(title)} </w:t>
  </w:r>
  <w:r>
    <w:rPr>${rPrDesc}</w:rPr>
    <w:t xml:space="preserve">${escapeXml(desc)}</w:t>
  </w:r>
</w:p>`;
}

function makeNumberedItem(numStr, title, desc) {
  const rPrTitle = `
    <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
    <w:b/><w:bCs/>
    <w:sz w:val="26"/><w:szCs w:val="26"/>
  `;
  const rPrDesc = `
    <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
    <w:sz w:val="26"/><w:szCs w:val="26"/>
  `;

  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="80" w:after="60" w:line="360" w:lineRule="auto"/>
    <w:ind w:firstLine="567"/>
    <w:jc w:val="both"/>
    <w:rPr>${rPrDesc}</w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>${rPrTitle}</w:rPr>
    <w:t xml:space="preserve">${escapeXml(numStr)} ${escapeXml(title)} </w:t>
  </w:r>
  <w:r>
    <w:rPr>${rPrDesc}</w:rPr>
    <w:t xml:space="preserve">${escapeXml(desc)}</w:t>
  </w:r>
</w:p>`;
}

function makeSubHeading(title) {
  return makePara(title, {
    bold: true,
    fontSize: 26,
    spaceBefore: 120,
    spaceAfter: 60,
    indent: 567
  });
}

function makeCaption(text) {
  return makePara(text, {
    italic: true,
    fontSize: 24, // 12pt
    align: 'center',
    spaceBefore: 80,
    spaceAfter: 160,
    indent: 0
  });
}

function makeDemoPlaceholder(desc) {
  return makePara(`[CẦN CHÈN ẢNH DEMO: ${desc}]`, {
    bold: true,
    italic: true,
    color: 'C00000',
    fontSize: 24,
    align: 'center',
    spaceBefore: 140,
    spaceAfter: 140,
    indent: 0
  });
}

function makeCodeBox(lines, label = '') {
  // Renders a shaded single-cell table for code / PlantUML / Mermaid / JSON
  const rowParas = lines.map(line => `
    <w:p>
      <w:pPr>
        <w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>
        <w:rPr>
          <w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>
          <w:sz w:val="19"/>
          <w:szCs w:val="19"/>
          <w:color w:val="222222"/>
        </w:rPr>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>
          <w:sz w:val="19"/>
          <w:szCs w:val="19"/>
          <w:color w:val="222222"/>
        </w:rPr>
        <w:t xml:space="preserve">${escapeXml(line)}</w:t>
      </w:r>
    </w:p>
  `).join('');

  return `
<w:tbl>
  <w:tblPr>
    <w:tblW w:w="8800" w:type="dxa"/>
    <w:jc w:val="center"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
      <w:left w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
      <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
      <w:right w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>
    </w:tblBorders>
  </w:tblPr>
  <w:tblGrid>
    <w:gridCol w:w="8800"/>
  </w:tblGrid>
  <w:tr>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="8800" w:type="dxa"/>
        <w:shd w:val="clear" w:color="auto" w:fill="F8F9FA"/>
        <w:tcMar>
          <w:top w:w="120" w:type="dxa"/>
          <w:left w:w="160" w:type="dxa"/>
          <w:bottom w:w="120" w:type="dxa"/>
          <w:right w:w="160" w:type="dxa"/>
        </w:tcMar>
      </w:tcPr>
      ${rowParas}
    </w:tc>
  </w:tr>
</w:tbl>`;
}

console.log('Helper functions defined');

module.exports = {
  makePara,
  makeBullet,
  makeNumberedItem,
  makeSubHeading,
  makeCaption,
  makeDemoPlaceholder,
  makeCodeBox
};

