const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { buildChapter1Content } = require('./generate_chapter_1');
const { buildSection23Content } = require('./build_full_section_2_3');
const { buildChapter3ContentV2 } = require('./generate_chapter_3_v2');

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// 100% matches user's uploaded image:
// Alignment: Justified
// First line: 1 cm (567 dxa), Left: 0, Right: 0
// Before: 6 pt (120 dxa), After: 6 pt (120 dxa)
// Line spacing: 1.5 lines (360 dxa)
// Regular Times New Roman 13pt, NO bold, NO italic, NO dashes/bullets
function makeAcademicPara(text) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:ind w:firstLine="567"/>
    <w:jc w:val="both"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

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
// 1. FRESH EXTRACT FROM ORIGINAL CLEAN BACKUP
// ==========================================
console.log('Extracting clean backup...');
const backupDocx = path.resolve('docs/official/DATN_PhanQuocTuan.backup.docx');
const buildDir = path.resolve('docs/official/build_thesis');
if (fs.existsSync(buildDir)) fs.rmSync(buildDir, { recursive: true, force: true });
fs.mkdirSync(buildDir, { recursive: true });

execSync(`tar -xf "${backupDocx}" -C "${buildDir}"`);

// Copy the 3 related app mockup images
console.log('Copying related app images to word/media...');
const mediaDir = path.join(buildDir, 'word/media');
if (!fs.existsSync(mediaDir)) fs.mkdirSync(mediaDir, { recursive: true });
const brainDir = 'C:/Users/tuanp/.gemini/antigravity/brain/3ed529f8-ba14-4b9a-9db4-d53b1afa2978';
fs.copyFileSync(path.join(brainDir, 'airtable_project_tracker_mockup_1795313692764.jpg'), path.join(mediaDir, 'airtable.jpg'));
fs.copyFileSync(path.join(brainDir, 'retool_interface_mockup_1795313735524.jpg'), path.join(mediaDir, 'retool.jpg'));
fs.copyFileSync(path.join(brainDir, 'google_appsheet_editor_mockup_1795313703616.jpg'), path.join(mediaDir, 'appsheet.jpg'));

// Copy the 5 skeleton wireframe images
console.log('Copying skeleton wireframe images to word/media...');
const wfDir = path.resolve('docs/diagrams/wireframes');
fs.copyFileSync(path.join(wfDir, 'wireframe_dynamic_form.png'), path.join(mediaDir, 'wireframe_form.png'));
fs.copyFileSync(path.join(wfDir, 'wireframe_dynamic_table.png'), path.join(mediaDir, 'wireframe_table.png'));
fs.copyFileSync(path.join(wfDir, 'wireframe_dynamic_kanban.png'), path.join(mediaDir, 'wireframe_kanban.png'));
fs.copyFileSync(path.join(wfDir, 'wireframe_dynamic_dashboard.png'), path.join(mediaDir, 'wireframe_dashboard.png'));
fs.copyFileSync(path.join(wfDir, 'wireframe_share_modal.png'), path.join(mediaDir, 'wireframe_share.png'));

// Update [Content_Types].xml for jpeg/jpg
console.log('Updating [Content_Types].xml...');
const ctPath = path.join(buildDir, '[Content_Types].xml');
let ctXml = fs.readFileSync(ctPath, 'utf-8');
if (!ctXml.includes('Extension="jpg"')) {
  ctXml = ctXml.replace('</Types>', '<Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="jpeg" ContentType="image/jpeg"/></Types>');
  fs.writeFileSync(ctPath, ctXml, 'utf-8');
}

// Update word/_rels/document.xml.rels
console.log('Updating document.xml.rels...');
const relsPath = path.join(buildDir, 'word/_rels/document.xml.rels');
let relsXml = fs.readFileSync(relsPath, 'utf-8');
if (!relsXml.includes('rId20')) {
  const newRels = '<Relationship Id="rId20" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/airtable.jpg"/><Relationship Id="rId21" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/retool.jpg"/><Relationship Id="rId22" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/appsheet.jpg"/><Relationship Id="rId30" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wireframe_form.png"/><Relationship Id="rId31" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wireframe_table.png"/><Relationship Id="rId32" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wireframe_kanban.png"/><Relationship Id="rId33" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wireframe_dashboard.png"/><Relationship Id="rId34" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wireframe_share.png"/>';
  relsXml = relsXml.replace('</Relationships>', newRels + '</Relationships>');
  fs.writeFileSync(relsPath, relsXml, 'utf-8');
}

const docXmlPath = path.join(buildDir, 'word/document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf-8');

// ==========================================
// 2. REORGANIZE & APPLY CHAPTER 1
// ==========================================
console.log('Applying Chapter 1 reorganization...');
// Find Chapter 1 boundaries in body (skip TOC < 60000)
const pRegex = /<w:p\b[^>]*>(.*?)<\/w:p>/gs;
let m;
let ch1TitleEnd = -1;
let ch2TitleStart = -1;
while ((m = pRegex.exec(xml)) !== null) {
  if (m.index < 60000) continue;
  const tRegex = /<w:t\b[^>]*>(.*?)<\/w:t>/gs;
  let tM, text = '';
  while ((tM = tRegex.exec(m[1])) !== null) text += tM[1];
  if (text.includes('CHƯƠNG 1.') && text.includes('TỔNG QUAN')) {
    ch1TitleEnd = m.index + m[0].length;
  }
  if (text.includes('CHƯƠNG 2.') && text.includes('PHÂN TÍCH')) {
    ch2TitleStart = m.index;
    break;
  }
}

if (ch1TitleEnd === -1 || ch2TitleStart === -1) {
  throw new Error(`Failed to locate Chapter 1 boundaries: ch1TitleEnd=${ch1TitleEnd}, ch2TitleStart=${ch2TitleStart}`);
}

console.log(`Replacing Chapter 1 body between ${ch1TitleEnd} and ${ch2TitleStart}...`);
const ch1BodyContent = buildChapter1Content();
xml = xml.substring(0, ch1TitleEnd) + '\n' + ch1BodyContent + '\n' + xml.substring(ch2TitleStart);

// ==========================================
// 3. APPLY SECTION 2.3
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
// 4. APPLY CHAPTER 3 (V2 - 100% formatted per user image)
// ==========================================
console.log('Applying Chapter 3 (V2)...');
const c3 = buildChapter3ContentV2();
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
xml = replaceParagraphWith(xml, 'Giới thiệu, mô tả ngắn chương 3…', c3.intro, 60000);

// ==========================================
// 5. APPLY CONCLUSION & FUTURE WORK
// ==========================================
console.log('Applying Conclusion & Future Work...');
const posConclusion = xml.indexOf('KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN', 100000);

// Remove old placeholder paragraphs between "Phần cuối báo cáo" and "TÀI LIỆU THAM KHẢO"
const p1 = xml.indexOf('Phần cuối báo cáo', posConclusion);
const p2 = xml.indexOf('TÀI LIỆU THAM KHẢO', posConclusion);
if (p1 !== -1 && p2 !== -1) {
  const beforeP1 = xml.substring(0, p1);
  const matchOpen = [...beforeP1.matchAll(/<w:p[\s>]/g)].pop();
  const beforeP2 = xml.substring(0, p2);
  const matchOpenP2 = [...beforeP2.matchAll(/<w:p[\s>]/g)].pop();
  xml = xml.substring(0, matchOpen.index) + xml.substring(matchOpenP2.index);
}

const introConclusion = makeAcademicPara(
  'Đề tài “Xây dựng nền tảng Low-code hướng lược đồ tích hợp AI tạo sinh” đã hoàn thành toàn bộ các mục tiêu nghiên cứu và nhiệm vụ kỹ thuật được đặt ra từ ban đầu. Nền tảng đã giải quyết bài toán cốt lõi trong việc thu hẹp khoảng cách giữa nhu cầu quản trị nghiệp vụ của người dùng không chuyên với quá trình tạo lập phần mềm, kết hợp hài hòa giữa kiến trúc hướng lược đồ và trí tuệ nhân tạo tạo sinh một cách an toàn và có kiểm soát.'
);

const ketQuaParas = [
  'Về mặt lý thuyết và kiến trúc phần mềm, đề tài đã đề xuất và hiện thực hóa thành công mô hình biểu diễn ứng dụng thông qua đối tượng đặc tả trừu tượng AppSpec. Cấu trúc này phân tách hoàn toàn tầng định nghĩa nghiệp vụ khỏi tầng hiển thị và lưu trữ, cho phép toàn bộ hệ thống giao diện tự động suy diễn và thích ứng linh hoạt theo cấu hình.',
  'Hệ thống đã khắc phục triệt để hiện tượng sai lệch cú pháp và ảo giác thường gặp ở các mô hình ngôn ngữ lớn bằng cách tích hợp bộ lọc cấu trúc Zod Schema tại tầng giao tiếp API. Mô hình Google Gemini được định hướng đóng vai trò kiến trúc sư dữ liệu, chỉ sinh ra các bản thiết kế hợp lệ và an toàn.',
  'Đề tài đã khai thác hiệu quả kiểu dữ liệu JSONB của PostgreSQL thông qua Prisma ORM với mô hình hai bảng cố định gồm AppDefinition và AppDataRecord. Giải pháp lưu trữ bán cấu trúc không phá hủy này triệt tiêu hoàn toàn nhu cầu chạy migration cơ sở dữ liệu vật lý khi lược đồ ứng dụng tiến hóa, bảo đảm an toàn dữ liệu lịch sử khi bổ sung hoặc tinh chỉnh trường thông tin.',
  'Về mặt sản phẩm và tính năng thực tiễn, đề tài đã xây dựng hệ thống web hoàn chỉnh trên nền tảng Next.js 15 kết hợp Tailwind CSS và thư viện thành phần shadcn/ui, mang lại hiệu năng cao và giao diện thuần Việt trực quan.',
  'Hệ thống đã hiện thực hóa thành công năm chế độ tương tác chuyên biệt gồm biểu mẫu động nhập liệu kèm kiểm tra lỗi tức thì, bảng dữ liệu tương tác hỗ trợ tìm kiếm và phân trang, bảng công việc trực quan hỗ trợ kéo thả điều chuyển trạng thái, bảng thống kê tự động tính toán chỉ số KPI và biểu đồ, cùng phân hệ biểu mẫu công khai có cơ chế chống gửi trùng lặp và giới hạn tần suất an toàn.',
  'Bên cạnh đó, đề tài đã tích hợp các công cụ hỗ trợ vận hành gồm tính năng sinh dữ liệu thử thông minh bằng AI, thư viện bảy mẫu ứng dụng chuẩn thực tế, trung tâm kiểm tra chất lượng dữ liệu, lưu cấu hình xem ưa thích và xuất báo cáo CSV chuẩn UTF-8 có BOM tương thích tốt với Microsoft Excel.',
  'Về mặt kiểm thử, toàn bộ mười ca kiểm thử chức năng bao quát chu trình ứng dụng đều đạt kết quả kỳ vọng. Mã nguồn dự án vượt qua kiểm tra tĩnh nghiêm ngặt của TypeScript Compiler với không lỗi kiểu dữ liệu, bảo đảm độ tin cậy và tính ổn định cao.'
].map(makeAcademicPara).join('');

const hanCheParas = [
  'Bên cạnh những kết quả tích cực đã đạt được, hệ thống vẫn còn một số điểm hạn chế kỹ thuật cần được nhìn nhận một cách khách quan.',
  'Hệ thống hiện tại mới hỗ trợ tốt các mối quan hệ một - nhiều cơ bản giữa hai thực thể; chưa tối ưu hóa việc quản lý các mối quan hệ nhiều - nhiều phức tạp hoặc thiết lập các quy tắc ràng buộc xóa tầng giữa các thực thể động.',
  'Khi số lượng bản ghi của một thực thể vượt quá hàng trăm nghìn hoặc hàng triệu dòng, việc truy vấn tìm kiếm toàn văn trên cột JSONB sẽ đòi hỏi cấu hình chỉ mục chuyên sâu GIN của cơ sở dữ liệu PostgreSQL hoặc cần tích hợp thêm giải pháp tìm kiếm phân tán như Elasticsearch.',
  'Hệ thống hiện mới phân định ranh giới giữa Người quản trị và Người dùng công khai ngoài mạng; chưa xây dựng phân hệ quản lý quyền hạn chi tiết theo vai trò đa cấp độ cho từng nhóm phòng ban nội bộ.',
  'Luồng sinh ứng dụng và các chức năng cố vấn AI vẫn phụ thuộc vào kết nối mạng Internet và hạn mức gọi API của nhà cung cấp dịch vụ Google Gemini.'
].map(makeAcademicPara).join('');

const huongPhatTrienParas = [
  'Để hoàn thiện và nâng cao tính ứng dụng của nền tảng trong thực tế, đề tài xác định một số hướng phát triển trọng tâm trong thời gian tới.',
  'Nghiên cứu cơ chế tự động phân tích tần suất truy vấn để sinh chỉ mục GIN trên các khóa JSONB phổ biến, đồng thời tích hợp bộ nhớ đệm phân tán Redis để tối ưu hóa tốc độ phản hồi cho các bảng dữ liệu có dung lượng lớn.',
  'Bổ sung trình thiết kế trực quan cho phép người dùng cấu hình các luồng tự động hóa quy trình nghiệp vụ khi có sự kiện thay đổi dữ liệu, chẳng hạn như tự động gửi thư điện tử thông báo, kích hoạt Webhook tích hợp sang các hệ thống phần mềm quản trị bên ngoài.',
  'Tích hợp khả năng kết nối với các mô hình ngôn ngữ lớn nguồn mở triển khai cục bộ phục vụ cho các doanh nghiệp có yêu cầu nghiêm ngặt về bảo mật thông tin nội bộ và không thể chuyển dữ liệu ra ngoài môi trường mạng.',
  'Hoàn thiện phân hệ quản lý người dùng nội bộ theo mô hình phân quyền dựa trên vai trò đa cấp độ, cho phép cấp quyền xem, sửa, xóa hoặc chỉ đọc theo từng thực thể, từng bản ghi hoặc từng trường dữ liệu cụ thể.'
].map(makeAcademicPara).join('');

xml = insertAfterKey(xml, 'Hướng phát triển trong tương lai', huongPhatTrienParas, posConclusion);
xml = insertAfterKey(xml, 'Hạn chế của đề tài', hanCheParas, posConclusion);
xml = insertAfterKey(xml, 'Kết quả đạt được', ketQuaParas, posConclusion);
xml = insertAfterKey(xml, 'KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN', introConclusion, posConclusion);

fs.writeFileSync(docXmlPath, xml, 'utf-8');
console.log('Full XML written. Total length:', xml.length);

// ==========================================
// 6. VALIDATE XML
// ==========================================
const psValidate = `
$xmlStr = [System.IO.File]::ReadAllText('${docXmlPath.replace(/\\/g, '\\\\')}', [System.Text.Encoding]::UTF8)
try {
    $x = New-Object System.Xml.XmlDocument
    $x.LoadXml($xmlStr)
    Write-Output "SUCCESS: Full document XML is 100% valid!"
} catch {
    Write-Output "VALIDATION FAILED: " + $_.Exception.ToString()
    exit 1
}
`;

fs.writeFileSync(path.resolve('scripts/validate_full.ps1'), psValidate, 'utf-8');
const valOut = execSync('powershell -ExecutionPolicy Bypass -File scripts/validate_full.ps1').toString();
console.log(valOut.trim());

// ==========================================
// 7. PACK INTO DOCX (BOTH DATN_PhanQuocTuan.docx and DATN_PhanQuocTuan_Final.docx)
// ==========================================
const fullZip = path.resolve('docs/official/full_thesis.zip');
const finalDocx = path.resolve('docs/official/DATN_PhanQuocTuan_Final.docx');
const targetDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');

if (fs.existsSync(fullZip)) fs.unlinkSync(fullZip);

const psPack = `
$src = '${buildDir}\\*'
$zip = '${fullZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Copy-Item -Path $zip -Destination '${finalDocx}' -Force
try {
    Copy-Item -Path $zip -Destination '${targetDocx}' -Force
} catch {
    Write-Output "Note: Target file locked, written to FinalDocx."
}
Remove-Item -Path $zip -Force
`;

fs.writeFileSync(path.resolve('scripts/pack_full.ps1'), psPack, 'utf-8');
const packOut = execSync('powershell -ExecutionPolicy Bypass -File scripts/pack_full.ps1').toString();
console.log(packOut.trim());

console.log('TargetDocx size:', fs.statSync(targetDocx).size);
console.log('FinalDocx size:', fs.statSync(finalDocx).size);
