const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { buildSection23Content } = require('./build_full_section_2_3');
const { buildChapter3Content } = require('./generate_chapter_3');

// 1. Clean working directory
const cleanExtractDir = path.resolve('docs/official/clean_extract');
if (fs.existsSync(cleanExtractDir)) fs.rmSync(cleanExtractDir, { recursive: true, force: true });
fs.mkdirSync(cleanExtractDir, { recursive: true });

// 2. Extract original backup
const originalBackup = path.resolve('docs/official/DATN_PhanQuocTuan.backup.docx');
console.log('Extracting from clean original backup:', originalBackup);
execSync(`tar -xf "${originalBackup}" -C "${cleanExtractDir}"`);

const docXmlPath = path.join(cleanExtractDir, 'word/document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf-8');

function insertAfterKey(xmlStr, searchKey, contentToInsert, minOffset = 0) {
  const keyIdx = xmlStr.indexOf(searchKey, minOffset);
  if (keyIdx === -1) {
    throw new Error(`Key not found: ${searchKey}`);
  }
  const closeP = xmlStr.indexOf('</w:p>', keyIdx);
  if (closeP === -1) {
    throw new Error(`Closing </w:p> not found for: ${searchKey}`);
  }
  const insertPos = closeP + 6;
  return xmlStr.substring(0, insertPos) + '\n' + contentToInsert + xmlStr.substring(insertPos);
}

function replaceParagraphWith(xmlStr, searchKey, newContent, minOffset = 0) {
  const keyIdx = xmlStr.indexOf(searchKey, minOffset);
  if (keyIdx === -1) {
    throw new Error(`Key not found for replace: ${searchKey}`);
  }
  const before = xmlStr.substring(0, keyIdx);
  const match = [...before.matchAll(/<w:p[\s>]/g)].pop();
  if (!match) throw new Error(`Opening <w:p> not found before: ${searchKey}`);
  const openP = match.index;
  const closeP = xmlStr.indexOf('</w:p>', keyIdx) + 6;
  return xmlStr.substring(0, openP) + newContent + xmlStr.substring(closeP);
}

// ==========================================
// APPLY SECTION 2.3
// ==========================================
console.log('Applying Section 2.3...');
const c23 = buildSection23Content();

xml = insertAfterKey(xml, '<w:t>.6. Thiết kế kiểm tra và bảo toàn dữ liệu</w:t>', c23.p236);
xml = insertAfterKey(xml, '<w:t>.5. Thiết kế giao diện và các chế độ hiển thị</w:t>', c23.p235);
xml = insertAfterKey(xml, '<w:t>.4. Thiết kế đặc tả ứng dụng</w:t>', c23.p234);
xml = insertAfterKey(xml, '<w:t>.3. Thiết kế dữ liệu</w:t>', c23.p233);
xml = insertAfterKey(xml, '<w:t>.2. Luồng tạo ứng dụng từ yêu cầu ngôn ngữ tự nhiên</w:t>', c23.p232);
xml = insertAfterKey(xml, '<w:t>.1. Kiến trúc tổng thể</w:t>', c23.p231);
xml = insertAfterKey(xml, '<w:t>. Thiết kế hệ thống</w:t>', c23.intro);

// ==========================================
// APPLY CHAPTER 3
// ==========================================
console.log('Applying Chapter 3...');
const c3 = buildChapter3Content();

// Insert from bottom to top in body (offset > 60000)
xml = insertAfterKey(xml, '3.4.3. Hạn chế', c3.p343, 60000);
xml = insertAfterKey(xml, '3.4.2. Ưu điểm', c3.p342, 60000);
xml = insertAfterKey(xml, '3.4.1. Kết quả đạt được', c3.p341, 60000);
xml = insertAfterKey(xml, '3.4. Đánh giá hệ thống', c3.p34Intro, 60000);

xml = insertAfterKey(xml, '3.3.3. Kiểm tra tính hợp lệ và chất lượng mã nguồn', c3.p333, 60000);
xml = insertAfterKey(xml, '3.3.2. Kết quả kiểm thử chức năng', c3.p332, 60000);
xml = insertAfterKey(xml, '3.3.1. Kịch bản kiểm thử', c3.p331, 60000);
xml = insertAfterKey(xml, '3.3. Kiểm thử hệ thống', c3.p33Intro, 60000);

xml = insertAfterKey(xml, '3.2.9. Phân tích xu hướng và tư vấn cải tiến bằng AI', c3.p329, 60000);
xml = insertAfterKey(xml, '3.2.8. Lưu chế độ xem và xuất dữ liệu', c3.p328, 60000);
xml = insertAfterKey(xml, '3.2.7. Kiểm tra chất lượng dữ liệu', c3.p327, 60000);
xml = insertAfterKey(xml, '3.2.6. Sinh dữ liệu thử và thư viện mẫu ứng dụng', c3.p326, 60000);
xml = insertAfterKey(xml, '3.2.5. Chia sẻ biểu mẫu công khai', c3.p325, 60000);
xml = insertAfterKey(xml, '3.2.4. Thống kê và bảng công việc Kanban', c3.p324, 60000);
xml = insertAfterKey(xml, '3.2.3. Biểu mẫu và bảng dữ liệu động', c3.p323, 60000);
xml = insertAfterKey(xml, '3.2.2. Quản lý đặc tả ứng dụng và dữ liệu', c3.p322, 60000);
xml = insertAfterKey(xml, '3.2.1. Tạo ứng dụng từ mô tả bằng ngôn ngữ tự nhiên', c3.p321, 60000);
xml = insertAfterKey(xml, '3.2. Xây dựng các chức năng chính', c3.p32Intro, 60000);

xml = insertAfterKey(xml, '3.1. Môi trường và công cụ phát triển', c3.p31, 60000);

// Replace the placeholder intro of Chapter 3
xml = replaceParagraphWith(xml, 'Giới thiệu, mô tả ngắn chương 3…', c3.intro, 60000);

// Save updated XML
fs.writeFileSync(docXmlPath, xml, 'utf-8');
console.log('Saved document.xml. Length:', xml.length);

// ==========================================
// VALIDATE XML WITH System.Xml.XmlDocument
// ==========================================
const psValidate = `
$xmlStr = [System.IO.File]::ReadAllText('${docXmlPath.replace(/\\/g, '\\\\')}', [System.Text.Encoding]::UTF8)
try {
    $x = New-Object System.Xml.XmlDocument
    $x.LoadXml($xmlStr)
    Write-Output "SUCCESS: XML is 100% valid and well-formed!"
} catch {
    Write-Output "VALIDATION FAILED: " + $_.Exception.ToString()
    exit 1
}
`;

fs.writeFileSync(path.resolve('scripts/validate_xml.ps1'), psValidate, 'utf-8');
const valResult = execSync('powershell -ExecutionPolicy Bypass -File scripts/validate_xml.ps1').toString();
console.log(valResult.trim());

// ==========================================
// REPACK INTO DOCX
// ==========================================
const finalZip = path.resolve('docs/official/rebuilt.zip');
const targetDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');

if (fs.existsSync(finalZip)) fs.unlinkSync(finalZip);

const psPack = `
$src = '${cleanExtractDir}\\*'
$zip = '${finalZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Move-Item -Path $zip -Destination '${targetDocx}' -Force
`;

fs.writeFileSync(path.resolve('scripts/repack.ps1'), psPack, 'utf-8');
execSync('powershell -ExecutionPolicy Bypass -File scripts/repack.ps1');

console.log('Repacked final DATN_PhanQuocTuan.docx. Size:', fs.statSync(targetDocx).size);

