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

// Exactly matches the user's uploaded image settings:
// Alignment: Justified
// First line indent: 1 cm (567 dxa), Left: 0, Right: 0
// Before: 6 pt (120 dxa), After: 6 pt (120 dxa)
// Line spacing: 1.5 lines (360 dxa)
// Regular font, NO bold, NO italic, NO bullets/dashes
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

// 1. Prepare paragraphs
const introText = makeAcademicPara(
  'Đề tài “Xây dựng nền tảng Low-code hướng lược đồ tích hợp AI tạo sinh” đã hoàn thành toàn bộ các mục tiêu nghiên cứu và nhiệm vụ kỹ thuật được đặt ra từ ban đầu. Nền tảng đã giải quyết bài toán cốt lõi trong việc thu hẹp khoảng cách giữa nhu cầu quản trị nghiệp vụ của người dùng không chuyên với quá trình tạo lập phần mềm, kết hợp hài hòa giữa kiến trúc hướng lược đồ và trí tuệ nhân tạo tạo sinh một cách an toàn và có kiểm soát.'
);

const ketQuaTexts = [
  'Về mặt lý thuyết và kiến trúc phần mềm, đề tài đã đề xuất và hiện thực hóa thành công mô hình biểu diễn ứng dụng thông qua đối tượng đặc tả trừu tượng AppSpec. Cấu trúc này phân tách hoàn toàn tầng định nghĩa nghiệp vụ khỏi tầng hiển thị và lưu trữ, cho phép toàn bộ hệ thống giao diện tự động suy diễn và thích ứng linh hoạt theo cấu hình.',
  'Hệ thống đã khắc phục triệt để hiện tượng sai lệch cú pháp và ảo giác thường gặp ở các mô hình ngôn ngữ lớn bằng cách tích hợp bộ lọc cấu trúc Zod Schema tại tầng giao tiếp API. Mô hình Google Gemini được định hướng đóng vai trò kiến trúc sư dữ liệu, chỉ sinh ra các bản thiết kế hợp lệ và an toàn.',
  'Đề tài đã khai thác hiệu quả kiểu dữ liệu JSONB của PostgreSQL thông qua Prisma ORM với mô hình hai bảng cố định gồm AppDefinition và AppDataRecord. Giải pháp lưu trữ bán cấu trúc không phá hủy này triệt tiêu hoàn toàn nhu cầu chạy migration cơ sở dữ liệu vật lý khi lược đồ ứng dụng tiến hóa, bảo đảm an toàn dữ liệu lịch sử khi bổ sung hoặc tinh chỉnh trường thông tin.',
  'Về mặt sản phẩm và tính năng thực tiễn, đề tài đã xây dựng hệ thống web hoàn chỉnh trên nền tảng Next.js 15 kết hợp Tailwind CSS và thư viện thành phần shadcn/ui, mang lại hiệu năng cao và giao diện thuần Việt trực quan.',
  'Hệ thống đã hiện thực hóa thành công năm chế độ tương tác chuyên biệt gồm biểu mẫu động nhập liệu kèm kiểm tra lỗi tức thì, bảng dữ liệu tương tác hỗ trợ tìm kiếm và phân trang, bảng công việc trực quan hỗ trợ kéo thả điều chuyển trạng thái, bảng thống kê tự động tính toán chỉ số KPI và biểu đồ, cùng phân hệ biểu mẫu công khai có cơ chế chống gửi trùng lặp và giới hạn tần suất an toàn.',
  'Bên cạnh đó, đề tài đã tích hợp các công cụ hỗ trợ vận hành gồm tính năng sinh dữ liệu thử thông minh bằng AI, thư viện bảy mẫu ứng dụng chuẩn thực tế, trung tâm kiểm tra chất lượng dữ liệu, lưu cấu hình xem ưa thích và xuất báo cáo CSV chuẩn UTF-8 có BOM tương thích tốt với Microsoft Excel.',
  'Về mặt kiểm thử, toàn bộ mười ca kiểm thử chức năng bao quát chu trình ứng dụng đều đạt kết quả kỳ vọng. Mã nguồn dự án vượt qua kiểm tra tĩnh nghiêm ngặt của TypeScript Compiler với không lỗi kiểu dữ liệu, bảo đảm độ tin cậy và tính ổn định cao.'
].map(makeAcademicPara).join('');

const hanCheTexts = [
  'Bên cạnh những kết quả tích cực đã đạt được, hệ thống vẫn còn một số điểm hạn chế kỹ thuật cần được nhìn nhận một cách khách quan.',
  'Hệ thống hiện tại mới hỗ trợ tốt các mối quan hệ một - nhiều cơ bản giữa hai thực thể; chưa tối ưu hóa việc quản lý các mối quan hệ nhiều - nhiều phức tạp hoặc thiết lập các quy tắc ràng buộc xóa tầng giữa các thực thể động.',
  'Khi số lượng bản ghi của một thực thể vượt quá hàng trăm nghìn hoặc hàng triệu dòng, việc truy vấn tìm kiếm toàn văn trên cột JSONB sẽ đòi hỏi cấu hình chỉ mục chuyên sâu GIN của cơ sở dữ liệu PostgreSQL hoặc cần tích hợp thêm giải pháp tìm kiếm phân tán như Elasticsearch.',
  'Hệ thống hiện mới phân định ranh giới giữa Người quản trị và Người dùng công khai ngoài mạng; chưa xây dựng phân hệ quản lý quyền hạn chi tiết theo vai trò đa cấp độ cho từng nhóm phòng ban nội bộ.',
  'Luồng sinh ứng dụng và các chức năng cố vấn AI vẫn phụ thuộc vào kết nối mạng Internet và hạn mức gọi API của nhà cung cấp dịch vụ Google Gemini.'
].map(makeAcademicPara).join('');

const huongPhatTrienTexts = [
  'Để hoàn thiện và nâng cao tính ứng dụng của nền tảng trong thực tế, đề tài xác định một số hướng phát triển trọng tâm trong thời gian tới.',
  'Nghiên cứu cơ chế tự động phân tích tần suất truy vấn để sinh chỉ mục GIN trên các khóa JSONB phổ biến, đồng thời tích hợp bộ nhớ đệm phân tán Redis để tối ưu hóa tốc độ phản hồi cho các bảng dữ liệu có dung lượng lớn.',
  'Bổ sung trình thiết kế trực quan cho phép người dùng cấu hình các luồng tự động hóa quy trình nghiệp vụ khi có sự kiện thay đổi dữ liệu, chẳng hạn như tự động gửi thư điện tử thông báo, kích hoạt Webhook tích hợp sang các hệ thống phần mềm quản trị bên ngoài.',
  'Tích hợp khả năng kết nối với các mô hình ngôn ngữ lớn nguồn mở triển khai cục bộ phục vụ cho các doanh nghiệp có yêu cầu nghiêm ngặt về bảo mật thông tin nội bộ và không thể chuyển dữ liệu ra ngoài môi trường mạng.',
  'Hoàn thiện phân hệ quản lý người dùng nội bộ theo mô hình phân quyền dựa trên vai trò đa cấp độ, cho phép cấp quyền xem, sửa, xóa hoặc chỉ đọc theo từng thực thể, từng bản ghi hoặc từng trường dữ liệu cụ thể.'
].map(makeAcademicPara).join('');

// 2. Extract current docx
const targetDocx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');
const workDir = path.resolve('docs/official/work_conclusion');
if (fs.existsSync(workDir)) fs.rmSync(workDir, { recursive: true, force: true });
fs.mkdirSync(workDir, { recursive: true });

execSync(`tar -xf "${targetDocx}" -C "${workDir}"`);
const docXmlPath = path.join(workDir, 'word/document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf-8');

// 3. Remove old placeholder paragraphs between "Phần cuối báo cáo" and "TÀI LIỆU THAM KHẢO"
const p1 = xml.indexOf('Phần cuối báo cáo', 400000);
const p2 = xml.indexOf('TÀI LIỆU THAM KHẢO', 400000);
if (p1 !== -1 && p2 !== -1) {
  const beforeP1 = xml.substring(0, p1);
  const matchOpen = [...beforeP1.matchAll(/<w:p[\s>]/g)].pop();
  const beforeP2 = xml.substring(0, p2);
  const matchOpenP2 = [...beforeP2.matchAll(/<w:p[\s>]/g)].pop();
  console.log('Removing old placeholder paragraphs range:', matchOpen.index, 'to', matchOpenP2.index);
  xml = xml.substring(0, matchOpen.index) + xml.substring(matchOpenP2.index);
}

// 4. Insert Conclusion sections from bottom to top in body (offset > 400000)
console.log('Inserting Conclusion sections...');
xml = insertAfterKey(xml, 'Hướng phát triển trong tương lai', huongPhatTrienTexts, 400000);
xml = insertAfterKey(xml, 'Hạn chế của đề tài', hanCheTexts, 400000);
xml = insertAfterKey(xml, 'Kết quả đạt được', ketQuaTexts, 400000);
xml = insertAfterKey(xml, 'KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN', introText, 400000);

fs.writeFileSync(docXmlPath, xml, 'utf-8');
console.log('Saved updated document.xml. Length:', xml.length);

// 5. Validate XML well-formedness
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

fs.writeFileSync(path.resolve('scripts/validate_conclusion.ps1'), psValidate, 'utf-8');
const valResult = execSync('powershell -ExecutionPolicy Bypass -File scripts/validate_conclusion.ps1').toString();
console.log(valResult.trim());

// 6. Repack into docx
const finalZip = path.resolve('docs/official/conclusion_pack.zip');
if (fs.existsSync(finalZip)) fs.unlinkSync(finalZip);

const psPack = `
$src = '${workDir}\\*'
$zip = '${finalZip}'
Compress-Archive -Path $src -DestinationPath $zip -Force
Move-Item -Path $zip -Destination '${targetDocx}' -Force
`;

fs.writeFileSync(path.resolve('scripts/repack_conclusion.ps1'), psPack, 'utf-8');
execSync('powershell -ExecutionPolicy Bypass -File scripts/repack_conclusion.ps1');

console.log('Repacked final DATN_PhanQuocTuan.docx. Size:', fs.statSync(targetDocx).size);

// 7. Word COM interop check
const psWord = `
try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $doc = $word.Documents.Open('${targetDocx.replace(/\\/g, '\\\\')}')
    Write-Output ("WORD COM VERIFIED: Opened document! Total pages: " + $doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticPages))
    $doc.Close([Microsoft.Office.Interop.Word.WdSaveOptions]::wdDoNotSaveChanges)
    $word.Quit()
} catch {
    Write-Output ("WORD COM ERROR: " + $_.Exception.ToString())
    if ($word) { $word.Quit() }
}
`;

fs.writeFileSync(path.resolve('scripts/test_word_conclusion.ps1'), psWord, 'utf-8');
const wordResult = execSync('powershell -ExecutionPolicy Bypass -File scripts/test_word_conclusion.ps1', { timeout: 15000 }).toString();
console.log(wordResult.trim());

