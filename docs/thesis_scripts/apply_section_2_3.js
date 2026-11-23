const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { buildSection23Content } = require('./build_full_section_2_3');

const docXmlPath = path.resolve('docs/official/docx_extracted/word/document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf-8');

const content = buildSection23Content();

// We know the exact text or tags for each heading:
// H2: 2.3. Thiết kế hệ thống: contains <w:t>. Thiết kế hệ thống</w:t> and <w:pStyle w:val="Heading2"/>
// H3 2.3.1: contains <w:t>.1. Kiến trúc tổng thể</w:t>
// H3 2.3.2: contains <w:t>.2. Luồng tạo ứng dụng từ yêu cầu ngôn ngữ tự nhiên</w:t>
// H3 2.3.3: contains <w:t>.3. Thiết kế dữ liệu</w:t>
// H3 2.3.4: contains <w:t>.4. Thiết kế đặc tả ứng dụng</w:t>
// H3 2.3.5: contains <w:t>.5. Thiết kế giao diện và các chế độ hiển thị</w:t>
// H3 2.3.6: contains <w:t>.6. Thiết kế kiểm tra và bảo toàn dữ liệu</w:t>

function insertAfterParagraph(xmlStr, searchKey, contentToInsert) {
  const keyIdx = xmlStr.indexOf(searchKey);
  if (keyIdx === -1) {
    throw new Error(`Search key not found: ${searchKey}`);
  }
  // Find the closing </w:p> for this paragraph
  const closeP = xmlStr.indexOf('</w:p>', keyIdx);
  if (closeP === -1) {
    throw new Error(`Closing </w:p> not found after: ${searchKey}`);
  }
  const insertPos = closeP + 6; // right after </w:p>
  return xmlStr.substring(0, insertPos) + '\n' + contentToInsert + xmlStr.substring(insertPos);
}

console.log('Inserting content into document.xml...');

// Note: To preserve string indices, we can do from bottom to top (2.3.6 -> 2.3.5 -> ... -> 2.3) or use the search keys sequentially!
xml = insertAfterParagraph(xml, '<w:t>.6. Thiết kế kiểm tra và bảo toàn dữ liệu</w:t>', content.p236);
xml = insertAfterParagraph(xml, '<w:t>.5. Thiết kế giao diện và các chế độ hiển thị</w:t>', content.p235);
xml = insertAfterParagraph(xml, '<w:t>.4. Thiết kế đặc tả ứng dụng</w:t>', content.p234);
xml = insertAfterParagraph(xml, '<w:t>.3. Thiết kế dữ liệu</w:t>', content.p233);
xml = insertAfterParagraph(xml, '<w:t>.2. Luồng tạo ứng dụng từ yêu cầu ngôn ngữ tự nhiên</w:t>', content.p232);
xml = insertAfterParagraph(xml, '<w:t>.1. Kiến trúc tổng thể</w:t>', content.p231);
xml = insertAfterParagraph(xml, '<w:t>. Thiết kế hệ thống</w:t>', content.intro);

fs.writeFileSync(docXmlPath, xml, 'utf-8');
console.log('Successfully written updated document.xml, new length:', xml.length);

// Repack into DATN_PhanQuocTuan.docx
const extractedDir = path.resolve('docs/official/docx_extracted');
const finalZip = path.resolve('docs/official/DATN_PhanQuocTuan_temp.zip');
const finalDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');

if (fs.existsSync(finalZip)) fs.unlinkSync(finalZip);

const psScript = `
$src = '${extractedDir}\\*'
$zip = '${finalZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Move-Item -Path $zip -Destination '${finalDocx}' -Force
`;

fs.writeFileSync(path.resolve('scripts/pack_final.ps1'), psScript, 'utf-8');
execSync('powershell -ExecutionPolicy Bypass -File scripts/pack_final.ps1');

console.log('Repacked final docx successfully. Size:', fs.statSync(finalDocx).size);

