const path = require('path');
const fs = require('fs');

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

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

function makeFigureImage(rId, docPrId) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:jc w:val="center"/>
  </w:pPr>
  <w:r>
    <w:drawing>
      <wp:inline distT="0" distB="0" distL="0" distR="0">
        <wp:extent cx="5500000" cy="3116667"/>
        <wp:effectExtent l="0" t="0" r="0" b="0"/>
        <wp:docPr id="${docPrId}" name="Picture ${docPrId}"/>
        <wp:cNvGraphicFramePr>
          <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
        </wp:cNvGraphicFramePr>
        <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:nvPicPr>
                <pic:cNvPr id="${docPrId}" name=""/>
                <pic:cNvPicPr/>
              </pic:nvPicPr>
              <pic:blipFill>
                <a:blip r:embed="${rId}"/>
                <a:stretch><a:fillRect/></a:stretch>
              </pic:blipFill>
              <pic:spPr>
                <a:xfrm>
                  <a:off x="0" y="0"/>
                  <a:ext cx="5500000" cy="3116667"/>
                </a:xfrm>
                <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
              </pic:spPr>
            </pic:pic>
          </a:graphicData>
        </a:graphic>
      </wp:inline>
    </w:drawing>
  </w:r>
</w:p>`;
}

function makeFigureCaption(captionText) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="60" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:jc w:val="center"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(captionText)}</w:t>
  </w:r>
</w:p>`;
}

function makeNumberedItem(num, title, body) {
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
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(num)} ${escapeXml(title)} </w:t>
  </w:r>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(body)}</w:t>
  </w:r>
</w:p>`;
}

function makeWireframeTable(rows) {
  // 3 Columns: STT (w: 900 dxa), Tên thành phần (w: 2700 dxa), Mô tả chức năng (w: 5400 dxa) -> Total = 9000 dxa
  const headerXml = `
  <w:tr>
    <w:trPr><w:tblHeader/></w:trPr>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="900" w:type="dxa"/>
        <w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>
        <w:tcMar>
          <w:top w:w="120" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="center"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>STT</w:t>
        </w:r>
      </w:p>
    </w:tc>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="2700" w:type="dxa"/>
        <w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>
        <w:tcMar>
          <w:top w:w="120" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="140" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="left"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>Tên thành phần</w:t>
        </w:r>
      </w:p>
    </w:tc>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="5400" w:type="dxa"/>
        <w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>
        <w:tcMar>
          <w:top w:w="120" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="140" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="left"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>Mô tả chức năng</w:t>
        </w:r>
      </w:p>
    </w:tc>
  </w:tr>`;

  const rowsXml = rows.map(r => `
  <w:tr>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="900" w:type="dxa"/>
        <w:tcMar>
          <w:top w:w="100" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="center"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>${escapeXml(r.stt)}</w:t>
        </w:r>
      </w:p>
    </w:tc>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="2700" w:type="dxa"/>
        <w:tcMar>
          <w:top w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="140" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="left"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>${escapeXml(r.name)}</w:t>
        </w:r>
      </w:p>
    </w:tc>
    <w:tc>
      <w:tcPr>
        <w:tcW w:w="5400" w:type="dxa"/>
        <w:tcMar>
          <w:top w:w="100" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="140" w:type="dxa"/>
        </w:tcMar>
        <w:vAlign w:val="center"/>
      </w:tcPr>
      <w:p>
        <w:pPr>
          <w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>
          <w:jc w:val="both"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
            <w:sz w:val="24"/><w:szCs w:val="24"/>
          </w:rPr>
          <w:t>${escapeXml(r.desc)}</w:t>
        </w:r>
      </w:p>
    </w:tc>
  </w:tr>`).join('');

  return `
<w:tbl>
  <w:tblPr>
    <w:tblW w:w="9000" w:type="dxa"/>
    <w:jc w:val="center"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
    </w:tblBorders>
  </w:tblPr>
  <w:tblGrid>
    <w:gridCol w:w="900"/>
    <w:gridCol w:w="2700"/>
    <w:gridCol w:w="5400"/>
  </w:tblGrid>
  ${headerXml}
  ${rowsXml}
</w:tbl>`;
}

function buildSection235Wireframes() {
  const parts = [];

  // Intro paragraph
  parts.push(makeAcademicPara(
    'Dựa trên thông tin đặc tả của từng thực thể trong AppSpec, hệ thống tự động suy luận và kết xuất động các thành phần giao diện chuyên biệt mà không cần lập trình mã nguồn bổ sung. Nhằm phục vụ công tác thiết kế và định hình chi tiết kiến trúc giao diện trước khi triển khai thực tế, tiểu mục này xây dựng năm bản vẽ thiết kế khung xương (Skeleton Wireframe) bám sát mã nguồn thành phần, kèm bảng đánh số chú thích chức năng chuẩn hóa:'
  ));

  // 1. DynamicForm
  parts.push(makeNumberedItem(
    '1.',
    'Biểu mẫu động (DynamicForm):',
    'Sử dụng React Hook Form kết hợp Zod Resolver được sinh trực tiếp từ Runtime Schema. Giao diện tự động render các ô nhập liệu thích ứng: ô nhập văn bản, ô chọn ngày với lịch trực quan, bộ chọn danh mục thả xuống và ô nhập tiền tệ tự động định dạng dấu phân cách nghìn theo chuẩn Việt Nam (VND). Form tích hợp cơ chế báo lỗi tức thì tại từng trường (inline validation message).'
  ));
  parts.push(makeFigureImage('rId30', '9101'));
  parts.push(makeFigureCaption('Hình 2.6: Thiết kế khung xương giao diện Biểu mẫu động nhập thông tin bản ghi'));
  parts.push(makeAcademicPara(
    'Bản thiết kế khung xương giao diện Biểu mẫu động (DynamicForm) mô tả cấu trúc trực quan phục vụ thu thập và cập nhật dữ liệu bản ghi theo thời gian thực. Giao diện được tổ chức theo bố cục thẻ chứa (Card container) với lưới thích ứng hai cột, phân định rõ ràng giữa khu vực tiêu đề chỉ dẫn, các trường nhập liệu chuyên biệt và thanh tác vụ điều khiển ở chân biểu mẫu.'
  ));
  parts.push(makeWireframeTable([
    { stt: '1', name: 'Vùng tiêu đề và chỉ dẫn (Form Header & Metadata)', desc: 'Hiển thị tên thực thể dữ liệu và văn bản hướng dẫn nhập liệu tóm tắt nhằm định hướng thao tác cho người dùng.' },
    { stt: '2', name: 'Nhãn trường và dấu hiệu bắt buộc (Field Label & Required Indicator)', desc: 'Mô tả ngữ nghĩa trường thông tin tương ứng kèm dấu sao đỏ đánh dấu ràng buộc dữ liệu bắt buộc không được bỏ trống.' },
    { stt: '3', name: 'Khối điều khiển nhập liệu động (Dynamic Input Controls)', desc: 'Cụm các thành phần nhập liệu tự thích ứng theo kiểu dữ liệu (văn bản ngắn, danh mục chọn, lịch chọn ngày, tiền tệ có định dạng).' },
    { stt: '4', name: 'Vùng thông báo lỗi kiểm thực tại chỗ (Inline Validation Error)', desc: 'Khối thông điệp cảnh báo màu đỏ hiển thị tức thì dưới ô nhập khi dữ liệu vi phạm quy tắc ràng buộc của lược đồ Runtime Zod.' },
    { stt: '5', name: 'Thanh tác vụ điều khiển chân trang (Form Action Bar)', desc: 'Chứa nút Hủy bỏ (đóng biểu mẫu/hủy thao tác) và nút Lưu thông tin (kích hoạt luồng kiểm thực và gửi dữ liệu lên máy chủ).' }
  ]));

  // 2. DynamicTable
  parts.push(makeNumberedItem(
    '2.',
    'Bảng dữ liệu động (DynamicTable):',
    'Hiển thị danh sách bản ghi dưới dạng bảng tương tác. Bảng hỗ trợ phân trang dữ liệu theo kích thước linh hoạt (10, 25, 50 dòng/trang), tìm kiếm văn bản toàn diện (full-text search) theo thời gian thực trên các trường văn bản, và sắp xếp đa cột (tăng/giảm dần). Mỗi dòng dữ liệu đi kèm menu thao tác: xem chi tiết, chỉnh sửa và xóa bản ghi với hộp thoại xác nhận an toàn.'
  ));
  parts.push(makeFigureImage('rId31', '9102'));
  parts.push(makeFigureCaption('Hình 2.7: Thiết kế khung xương giao diện Bảng dữ liệu động và phân trang'));
  parts.push(makeAcademicPara(
    'Bản thiết kế khung xương giao diện Bảng dữ liệu động (DynamicTable) định hình cấu trúc tra cứu, duyệt và thao tác hàng loạt trên tập dữ liệu của thực thể. Bố cục gồm thanh công cụ tra cứu phía trên, bảng lưới dữ liệu đa cột có thanh tiêu đề hỗ trợ sắp xếp và thanh điều hướng phân trang linh hoạt ở chân bảng.'
  ));
  parts.push(makeWireframeTable([
    { stt: '1', name: 'Thanh tìm kiếm toàn văn (Full-text Search Bar)', desc: 'Tiếp nhận từ khóa của người dùng để thực hiện lọc và khớp dữ liệu tức thì trên toàn bộ các trường chuỗi ký tự trong bảng.' },
    { stt: '2', name: 'Chỉ số thống kê tổng lượng bản ghi (Record Counter)', desc: 'Hiển thị tổng số lượng bản ghi thỏa mãn điều kiện lọc hiện tại, giúp người dùng nắm bắt quy mô tập dữ liệu.' },
    { stt: '3', name: 'Hàng tiêu đề cột có sắp xếp (Sortable Column Headers)', desc: 'Hiển thị tên các trường thông tin kèm biểu tượng mũi tên cho phép đảo chiều sắp xếp dữ liệu (tăng dần / giảm dần).' },
    { stt: '4', name: 'Hàng dữ liệu khung xương (Data Rows & Status Badges)', desc: 'Hiển thị giá trị các trường dữ liệu của từng bản ghi, tích hợp huy hiệu màu chuẩn hóa cho các trường trạng thái danh mục.' },
    { stt: '5', name: 'Cột tác vụ điều khiển bản ghi (Row Action Controls)', desc: 'Cung cấp cụm nút thao tác nhanh trên từng dòng dữ liệu gồm xem chi tiết, chỉnh sửa và xóa bản ghi kèm xác nhận an toàn.' },
    { stt: '6', name: 'Bộ điều hướng phân trang (Pagination Controls)', desc: 'Hiển thị chỉ số trang hiện tại trên tổng số trang và cung cấp hai nút chuyển trang (Trước / Sau) kiểm soát tải dữ liệu.' }
  ]));

  // 3. DynamicKanban
  parts.push(makeNumberedItem(
    '3.',
    'Bảng công việc trực quan (DynamicKanban):',
    'Tự động nhận diện thực thể có trường kiểu select đóng vai trò trạng thái quy trình. Hệ thống phân chia dữ liệu thành các cột trạng thái (lanes) trực quan. Người dùng có thể kéo - thả (drag-and-drop) thẻ bản ghi từ cột này sang cột khác; hệ thống kiểm tra tính hợp lệ của bước chuyển trạng thái (validateTransition) trước khi phát lệnh Server Action cập nhật cơ sở dữ liệu.'
  ));
  parts.push(makeFigureImage('rId32', '9103'));
  parts.push(makeFigureCaption('Hình 2.8: Thiết kế khung xương giao diện Bảng công việc trực quan Kanban'));
  parts.push(makeAcademicPara(
    'Bản thiết kế khung xương giao diện Bảng công việc Kanban (DynamicKanban) mô hình hóa quy trình xử lý dữ liệu theo các giai đoạn trạng thái nghiệp vụ. Giao diện bố trí theo các làn công việc (Lanes) nằm ngang tương ứng với từng giá trị của trường trạng thái, hỗ trợ cơ chế kéo thả thẻ bản ghi trực quan và an toàn.'
  ));
  parts.push(makeWireframeTable([
    { stt: '1', name: 'Thanh định danh quy trình (Kanban Header & Guide)', desc: 'Thể hiện tiêu đề quy trình làm việc và dòng chỉ dẫn người dùng về thao tác kéo thả thẻ giữa các cột trạng thái.' },
    { stt: '2', name: 'Tiêu đề cột trạng thái (Kanban Lane Header)', desc: 'Xác định tên của trạng thái hoặc bước xử lý trong quy trình nghiệp vụ (ví dụ: Tiếp nhận, Đang xử lý, Hoàn thành).' },
    { stt: '3', name: 'Huy hiệu đếm số lượng thẻ (Lane Counter Badge)', desc: 'Hiển thị số lượng bản ghi hiện có trong từng cột trạng thái nhằm kiểm soát tiến độ và phân bổ khối lượng công việc.' },
    { stt: '4', name: 'Thẻ công việc tóm tắt (Draggable Kanban Card)', desc: 'Hiển thị trường định danh chính của bản ghi cùng danh sách các cặp khóa - giá trị phụ, hỗ trợ người dùng nắm bắt nhanh thông tin.' },
    { stt: '5', name: 'Khu vực tiếp nhận thẻ kéo thả (Droppable Lane Area)', desc: 'Không gian chứa các thẻ công việc có khả năng bắt sự kiện thả (Drop) để kiểm tra tính hợp lệ của quy tắc chuyển trạng thái.' }
  ]));

  // 4. DynamicDashboard
  parts.push(makeNumberedItem(
    '4.',
    'Bảng thống kê trực quan (DynamicDashboard):',
    'Phân tích cấu trúc dữ liệu để tính toán tự động các chỉ số đo lường hiệu suất chính (KPI: tổng số bản ghi, tổng số tiền lũy kế, giá trị trung bình của các trường số). Hệ thống tự động tạo các biểu đồ phân bố danh mục (Pie Chart, Bar Chart) dựa trên dữ liệu thực tế, giúp người quản trị nắm bắt tình hình hoạt động tức thì.'
  ));
  parts.push(makeFigureImage('rId33', '9104'));
  parts.push(makeFigureCaption('Hình 2.9: Thiết kế khung xương giao diện Bảng thống kê trực quan và biểu đồ'));
  parts.push(makeAcademicPara(
    'Bản thiết kế khung xương giao diện Bảng thống kê trực quan (DynamicDashboard) định dạng không gian tổng hợp và phân tích dữ liệu phục vụ công tác giám sát điều hành. Giao diện kết hợp giữa hàng thẻ chỉ số đo lường hiệu suất cốt lõi (KPI Cards) ở phía trên và lưới các biểu đồ phân tích xu hướng chuyên sâu ở phía dưới.'
  ));
  parts.push(makeWireframeTable([
    { stt: '1', name: 'Hàng thẻ chỉ số hiệu suất chính (KPI Metric Cards)', desc: 'Hiển thị các chỉ số tổng hợp quan trọng gồm tổng số bản ghi, tổng tích lũy tiền tệ và giá trị trung bình kèm biểu tượng minh họa.' },
    { stt: '2', name: 'Biểu đồ cột phân tích phân bổ (Bar Chart Component)', desc: 'Trực quan hóa giá trị định lượng của các bản ghi theo trục tọa độ X-Y, giúp so sánh độ lớn giữa các đối tượng quản trị.' },
    { stt: '3', name: 'Biểu đồ tròn cơ cấu danh mục (Pie/Donut Chart Component)', desc: 'Thể hiện tỷ trọng phần trăm phân bố của các nhóm giá trị trong trường lựa chọn danh mục (Select/Category).' },
    { stt: '4', name: 'Khối chú giải danh mục biểu đồ (Chart Legend Indicators)', desc: 'Bảng quy ước màu sắc ánh xạ tương ứng với từng nhóm nhãn dữ liệu để người dùng nhận diện thông tin trên biểu đồ tròn.' }
  ]));

  // 5. PublicFormGuard & ShareModal / PublicFormClient
  parts.push(makeNumberedItem(
    '5.',
    'Phân hệ thu thập thông tin công khai (PublicFormGuard & PublicFormClient):',
    'Cung cấp trang đích độc lập phục vụ thu thập dữ liệu từ cộng đồng qua đường liên kết (/share/[appId]) hoặc mã nhúng nhúng trực tiếp vào website ngoài (/embed/[appId]). Phân hệ tích hợp các chốt kiểm soát an toàn: kiểm tra thời hạn mở biểu mẫu (expiresAt), kiểm tra và chặn trùng lặp dữ liệu (allowDuplicate), giới hạn tần suất gửi tin phòng chống spam, và hiển thị thông điệp cảm ơn tùy biến sau khi gửi thành công.'
  ));
  parts.push(makeFigureImage('rId34', '9105'));
  parts.push(makeFigureCaption('Hình 2.10: Thiết kế khung xương giao diện Hộp thoại chia sẻ và Biểu mẫu công khai'));
  parts.push(makeAcademicPara(
    'Bản thiết kế khung xương giao diện Hộp thoại chia sẻ (ShareModal) và Biểu mẫu công khai (PublicFormClient) mô hình hóa phân hệ phân phối ứng dụng ra ngoài môi trường mạng. Giao diện được thiết kế dạng hộp thoại nổi (Modal dialog) tối giản, cung cấp đầy đủ các phương thức tiếp cận biểu mẫu từ xa và kiểm soát thu thập dữ liệu an toàn.'
  ));
  parts.push(makeWireframeTable([
    { stt: '1', name: 'Tiêu đề hộp thoại và chỉ dẫn phát hành (Modal Header & Guide)', desc: 'Cung cấp tiêu đề nhận diện phân hệ chia sẻ và tóm tắt các hình thức công khai biểu mẫu cho cộng đồng.' },
    { stt: '2', name: 'Bộ chuyển đổi phương thức chia sẻ (Sharing Mode Tabs)', desc: 'Cho phép người quản trị lựa chọn giữa chế độ tạo liên kết trực tiếp kèm mã QR (Link & QR) hoặc lấy mã nhúng iframe (Embed).' },
    { stt: '3', name: 'Khung sao chép liên kết trực tuyến (Public URL Bar & Copy Button)', desc: 'Hộp chứa đường dẫn tĩnh /share/[appId] đi kèm nút sao chép nhanh vào bộ nhớ tạm (Clipboard) chỉ với một thao tác bấm.' },
    { stt: '4', name: 'Khung hiển thị mã QR ma trận (Interactive QR Code Block)', desc: 'Tạo tự động mã phản hồi nhanh QR tương thích liên kết ứng dụng, hỗ trợ người dùng quét nhanh bằng thiết bị di động.' },
    { stt: '5', name: 'Nút mở xem trước biểu mẫu công khai (External Launch Button)', desc: 'Liên kết điều hướng mở trực tiếp trang giao diện thu thập dữ liệu công khai trên tab trình duyệt mới để người quản trị kiểm tra.' }
  ]));

  return parts.join('\n');
}

module.exports = {
  buildSection235Wireframes
};

