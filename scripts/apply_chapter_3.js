const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { buildChapter3Content } = require('./generate_chapter_3');

const docXmlPath = path.resolve('docs/official/docx_extracted/word/document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf-8');

const content = buildChapter3Content();

function insertAfterKey(xmlStr, searchKey, contentToInsert) {
  // Search after offset 60000 to be in the body (skip TOC)
  const keyIdx = xmlStr.indexOf(searchKey, 60000);
  if (keyIdx === -1) {
    throw new Error(`Key not found in body: ${searchKey}`);
  }
  const closeP = xmlStr.indexOf('</w:p>', keyIdx);
  if (closeP === -1) {
    throw new Error(`Closing </w:p> not found for: ${searchKey}`);
  }
  const insertPos = closeP + 6;
  return xmlStr.substring(0, insertPos) + '\n' + contentToInsert + xmlStr.substring(insertPos);
}

function replaceParagraphWith(xmlStr, searchKey, newContent) {
  const keyIdx = xmlStr.indexOf(searchKey, 60000);
  if (keyIdx === -1) {
    throw new Error(`Key not found for replace: ${searchKey}`);
  }
  const openP = xmlStr.lastIndexOf('<w:p', keyIdx);
  const closeP = xmlStr.indexOf('</w:p>', keyIdx) + 6;
  return xmlStr.substring(0, openP) + newContent + xmlStr.substring(closeP);
}

console.log('Applying Chapter 3 content from bottom to top...');

// 3.4
xml = insertAfterKey(xml, '3.4.3. Hạn chế', content.p343);
xml = insertAfterKey(xml, '3.4.2. Ưu điểm', content.p342);
xml = insertAfterKey(xml, '3.4.1. Kết quả đạt được', content.p341);
xml = insertAfterKey(xml, '3.4. Đánh giá hệ thống', content.p34Intro);

// 3.3
xml = insertAfterKey(xml, '3.3.3. Kiểm tra tính hợp lệ và chất lượng mã nguồn', content.p333);
xml = insertAfterKey(xml, '3.3.2. Kết quả kiểm thử chức năng', content.p332);
xml = insertAfterKey(xml, '3.3.1. Kịch bản kiểm thử', content.p331);
xml = insertAfterKey(xml, '3.3. Kiểm thử hệ thống', content.p33Intro);

// 3.2
xml = insertAfterKey(xml, '3.2.9. Phân tích xu hướng và tư vấn cải tiến bằng AI', content.p329);
xml = insertAfterKey(xml, '3.2.8. Lưu chế độ xem và xuất dữ liệu', content.p328);
xml = insertAfterKey(xml, '3.2.7. Kiểm tra chất lượng dữ liệu', content.p327);
xml = insertAfterKey(xml, '3.2.6. Sinh dữ liệu thử và thư viện mẫu ứng dụng', content.p326);
xml = insertAfterKey(xml, '3.2.5. Chia sẻ biểu mẫu công khai', content.p325);
xml = insertAfterKey(xml, '3.2.4. Thống kê và bảng công việc Kanban', content.p324);
xml = insertAfterKey(xml, '3.2.3. Biểu mẫu và bảng dữ liệu động', content.p323);
xml = insertAfterKey(xml, '3.2.2. Quản lý đặc tả ứng dụng và dữ liệu', content.p322);
xml = insertAfterKey(xml, '3.2.1. Tạo ứng dụng từ mô tả bằng ngôn ngữ tự nhiên', content.p321);
xml = insertAfterKey(xml, '3.2. Xây dựng các chức năng chính', content.p32Intro);

// 3.1
xml = insertAfterKey(xml, '3.1. Môi trường và công cụ phát triển', content.p31);

// Intro replacement
xml = replaceParagraphWith(xml, 'Giới thiệu, mô tả ngắn chương 3…', content.intro);

fs.writeFileSync(docXmlPath, xml, 'utf-8');
console.log('Successfully updated document.xml, new length:', xml.length);

// Repack into DATN_PhanQuocTuan.docx
const extractedDir = path.resolve('docs/official/docx_extracted');
const finalZip = path.resolve('docs/official/DATN_PhanQuocTuan_ch3.zip');
const finalDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');

if (fs.existsSync(finalZip)) fs.unlinkSync(finalZip);

const psScript = `
$src = '${extractedDir}\\*'
$zip = '${finalZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Move-Item -Path $zip -Destination '${finalDocx}' -Force
`;

fs.writeFileSync(path.resolve('scripts/pack_ch3.ps1'), psScript, 'utf-8');
execSync('powershell -ExecutionPolicy Bypass -File scripts/pack_ch3.ps1');

console.log('Repacked final docx successfully with Chapter 3. Size:', fs.statSync(finalDocx).size);

