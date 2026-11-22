const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const docx = path.resolve('docs/official/DATN_PhanQuocTuan.docx');
const verifyDir = path.resolve('docs/official/verify_extracted');

if (!fs.existsSync(verifyDir)) fs.mkdirSync(verifyDir, { recursive: true });
execSync(`tar -xf "${docx}" -C "${verifyDir}"`);

const docXml = fs.readFileSync(path.join(verifyDir, 'word/document.xml'), 'utf-8');
console.log('Verified extraction. XML length:', docXml.length);
console.log('Contains 2.3 intro:', docXml.includes('Dựa trên kết quả phân tích yêu cầu tại Mục 2.2'));
console.log('Contains 2.3.1 text:', docXml.includes('Tầng giao diện người dùng (Presentation Layer):'));
console.log('Contains 2.3.2 text:', docXml.includes('Quy trình chuyển đổi một câu lệnh mô tả nghiệp vụ'));
console.log('Contains 2.3.3 text:', docXml.includes('Bảng AppDataRecord:'));
console.log('Contains 2.3.4 text:', docXml.includes('Các thuộc tính cốt lõi của trường dữ liệu (FieldSpec):'));
console.log('Contains 2.3.5 text:', docXml.includes('[CẦN CHÈN ẢNH DEMO: Giao diện Biểu mẫu động nhập thông tin bản ghi]'));
console.log('Contains 2.3.6 text:', docXml.includes('Runtime Schema Compilation - buildRuntimeZod'));
console.log('Contains Chuong 3:', docXml.includes('CHƯƠNG 3. XÂY DỰNG, KIỂM THỬ VÀ ĐÁNH GIÁ HỆ THỐNG'));

