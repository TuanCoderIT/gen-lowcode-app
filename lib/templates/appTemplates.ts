import type { AppSpec } from "@/lib/schemas/appSpecSchema";

const DEFAULT_LOCALE = {
  language: "vi" as const,
  currency: "VND" as const,
  timezone: "Asia/Ho_Chi_Minh",
  dateFormat: "DD/MM/YYYY" as const,
};

export interface AppTemplate {
  id: string;
  name: string;
  description: string;
  prompt: string;
  appSpec: AppSpec;
}

const crmSpec: AppSpec = {
  appId: "app_crm_khach_hang",
  appName: "CRM Khách hàng",
  description: "Theo dõi khách hàng, cơ hội bán hàng và giá trị hợp đồng.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "blue",
  publicForm: { thankYouMessage: "Cảm ơn bạn đã để lại thông tin liên hệ." },
  entities: [
    {
      entityName: "Customer",
      tableName: "customers",
      displayName: "Khách hàng",
      fields: [
        { fieldName: "company_name", label: "Tên công ty", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "contact_name", label: "Người liên hệ", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "email", label: "Email", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
        { fieldName: "phone", label: "Số điện thoại", dataType: "phone", component: "PhoneInput", required: false, displayInTable: true },
        { fieldName: "deal_stage", label: "Giai đoạn", dataType: "string", component: "Select", required: true, options: [{ label: "Tiềm năng", value: "lead" }, { label: "Đang tư vấn", value: "qualified" }, { label: "Đã chốt", value: "won" }, { label: "Không thành công", value: "lost" }], displayInTable: true },
        { fieldName: "deal_value", label: "Giá trị hợp đồng", dataType: "currency", component: "CurrencyInput", required: false, displayInTable: true },
        { fieldName: "notes", label: "Ghi chú", dataType: "textarea", component: "Textarea", required: false, displayInTable: false },
      ],
    },
  ],
};

const hrSpec: AppSpec = {
  appId: "app_quan_ly_nhan_su",
  appName: "Quản lý nhân sự",
  description: "Quản lý hồ sơ, phòng ban và trạng thái làm việc của nhân viên.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "emerald",
  entities: [
    {
      entityName: "Employee",
      tableName: "employees",
      displayName: "Nhân viên",
      fields: [
        { fieldName: "full_name", label: "Họ và tên", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "email", label: "Email công việc", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
        { fieldName: "department", label: "Phòng ban", dataType: "string", component: "Select", required: true, options: [{ label: "Kinh doanh", value: "sales" }, { label: "Marketing", value: "marketing" }, { label: "Công nghệ", value: "technology" }, { label: "Vận hành", value: "operations" }], displayInTable: true },
        { fieldName: "salary", label: "Mức lương", dataType: "currency", component: "CurrencyInput", required: true, displayInTable: true },
        { fieldName: "employment_status", label: "Trạng thái làm việc", dataType: "string", component: "Select", required: true, options: [{ label: "Đang làm việc", value: "active" }, { label: "Tạm nghỉ", value: "leave" }, { label: "Đã nghỉ việc", value: "inactive" }], displayInTable: true },
        { fieldName: "start_date", label: "Ngày gia nhập", dataType: "date", component: "DatePicker", required: true, displayInTable: true },
        { fieldName: "emergency_phone", label: "Điện thoại khẩn cấp", dataType: "phone", component: "PhoneInput", required: false, isPublic: false, displayInTable: false },
      ],
    },
  ],
};

const inventorySpec: AppSpec = {
  appId: "app_quan_ly_kho_hang",
  appName: "Quản lý kho hàng",
  description: "Theo dõi sản phẩm, tồn kho, giá bán và vị trí lưu trữ.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "amber",
  entities: [
    {
      entityName: "Product",
      tableName: "products",
      displayName: "Sản phẩm",
      fields: [
        { fieldName: "sku", label: "Mã sản phẩm", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "product_name", label: "Tên sản phẩm", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "category", label: "Danh mục", dataType: "string", component: "Select", required: true, options: [{ label: "Điện tử", value: "electronics" }, { label: "Gia dụng", value: "home" }, { label: "Văn phòng phẩm", value: "office" }], displayInTable: true },
        { fieldName: "stock_quantity", label: "Số lượng tồn", dataType: "number", component: "NumberInput", required: true, validation: { min: 0 }, displayInTable: true },
        { fieldName: "unit_price", label: "Đơn giá", dataType: "currency", component: "CurrencyInput", required: true, validation: { min: 0 }, displayInTable: true },
        { fieldName: "warehouse_address", label: "Địa chỉ kho", dataType: "address", component: "AddressInput", required: false, displayInTable: false },
        { fieldName: "product_image", label: "Ảnh sản phẩm", dataType: "file", component: "FileUpload", required: false, displayInTable: false },
      ],
    },
  ],
};

const supportSpec: AppSpec = {
  appId: "app_ticket_ho_tro",
  appName: "Ticket hỗ trợ",
  description: "Tiếp nhận, phân loại và xử lý yêu cầu hỗ trợ khách hàng.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "violet",
  entities: [
    {
      entityName: "Ticket",
      tableName: "tickets",
      displayName: "Ticket hỗ trợ",
      fields: [
        { fieldName: "subject", label: "Tiêu đề", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "description", label: "Nội dung yêu cầu", dataType: "textarea", component: "Textarea", required: true, displayInTable: false },
        { fieldName: "priority", label: "Mức độ ưu tiên", dataType: "string", component: "Select", required: true, options: [{ label: "Thấp", value: "low" }, { label: "Trung bình", value: "medium" }, { label: "Cao", value: "high" }], displayInTable: true },
        { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", required: true, options: [{ label: "Mới", value: "new" }, { label: "Đang xử lý", value: "in_progress" }, { label: "Đã giải quyết", value: "resolved" }], displayInTable: true },
        { fieldName: "requester_email", label: "Email người gửi", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
        { fieldName: "assigned_agent", label: "Nhân viên phụ trách", dataType: "string", component: "Select", required: false, relation: { targetEntity: "SupportAgent", displayField: "full_name" }, isPublic: false, displayInTable: true },
      ],
    },
    {
      entityName: "SupportAgent",
      tableName: "support_agents",
      displayName: "Nhân viên hỗ trợ",
      fields: [
        { fieldName: "full_name", label: "Họ và tên", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "email", label: "Email", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
      ],
    },
  ],
};

const clinicSpec: AppSpec = {
  appId: "app_phong_kham",
  appName: "Quản lý phòng khám",
  description: "Quản lý bệnh nhân, lịch hẹn và thông tin khám bệnh.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "rose",
  publicForm: { thankYouMessage: "Phòng khám đã nhận thông tin đặt lịch của bạn." },
  entities: [
    {
      entityName: "Appointment",
      tableName: "appointments",
      displayName: "Lịch hẹn",
      fields: [
        { fieldName: "patient_name", label: "Tên bệnh nhân", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "phone", label: "Số điện thoại", dataType: "phone", component: "PhoneInput", required: true, displayInTable: true },
        { fieldName: "doctor_id", label: "Bác sĩ", dataType: "string", component: "Select", required: true, relation: { targetEntity: "Doctor", displayField: "full_name" }, displayInTable: true },
        { fieldName: "appointment_date", label: "Ngày hẹn", dataType: "date", component: "DatePicker", required: true, displayInTable: true },
        { fieldName: "symptoms", label: "Triệu chứng", dataType: "textarea", component: "Textarea", required: false, displayInTable: false },
        { fieldName: "patient_rating", label: "Mức độ hài lòng", dataType: "rating", component: "Rating", required: false, displayInTable: true },
        { fieldName: "status", label: "Trạng thái", dataType: "string", component: "Select", required: true, options: [{ label: "Đã đặt", value: "booked" }, { label: "Đã khám", value: "completed" }, { label: "Đã hủy", value: "cancelled" }], displayInTable: true },
      ],
    },
    {
      entityName: "Doctor",
      tableName: "doctors",
      displayName: "Bác sĩ",
      fields: [
        { fieldName: "full_name", label: "Họ và tên", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "specialty", label: "Chuyên khoa", dataType: "string", component: "TextInput", required: true, displayInTable: true },
      ],
    },
  ],
};

const educationSpec: AppSpec = {
  appId: "app_quan_ly_giao_duc",
  appName: "Quản lý giáo dục",
  description: "Theo dõi học viên, lớp học, môn học và tiến độ học tập.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "emerald",
  entities: [
    {
      entityName: "Student",
      tableName: "students",
      displayName: "Học viên",
      fields: [
        { fieldName: "full_name", label: "Họ và tên", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "email", label: "Email", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
        { fieldName: "class_name", label: "Lớp học", dataType: "string", component: "Select", required: true, options: [{ label: "Lớp A1", value: "a1" }, { label: "Lớp A2", value: "a2" }, { label: "Lớp B1", value: "b1" }], displayInTable: true },
        { fieldName: "guardian_phone", label: "Số điện thoại phụ huynh", dataType: "phone", component: "PhoneInput", required: true, displayInTable: true },
        { fieldName: "subjects", label: "Môn học quan tâm", dataType: "multiselect", component: "MultiSelect", required: false, options: [{ label: "Toán", value: "math" }, { label: "Ngữ văn", value: "literature" }, { label: "Tiếng Anh", value: "english" }, { label: "Khoa học", value: "science" }], displayInTable: false },
        { fieldName: "satisfaction_rating", label: "Đánh giá lớp học", dataType: "rating", component: "Rating", required: false, displayInTable: true },
        { fieldName: "address", label: "Địa chỉ", dataType: "address", component: "AddressInput", required: false, displayInTable: false },
      ],
    },
  ],
};

const eventSpec: AppSpec = {
  appId: "app_quan_ly_su_kien",
  appName: "Quản lý sự kiện",
  description: "Quản lý người tham dự, loại vé và trạng thái đăng ký sự kiện.",
  version: "1.0.0",
  workspaceId: "default",
  locale: DEFAULT_LOCALE,
  theme: "violet",
  publicForm: { thankYouMessage: "Đăng ký thành công. Hẹn gặp bạn tại sự kiện!" },
  entities: [
    {
      entityName: "Attendee",
      tableName: "attendees",
      displayName: "Người tham dự",
      fields: [
        { fieldName: "full_name", label: "Họ và tên", dataType: "string", component: "TextInput", required: true, displayInTable: true },
        { fieldName: "email", label: "Email", dataType: "string", component: "EmailInput", required: true, displayInTable: true },
        { fieldName: "phone", label: "Số điện thoại", dataType: "phone", component: "PhoneInput", required: true, displayInTable: true },
        { fieldName: "ticket_type", label: "Loại vé", dataType: "string", component: "Select", required: true, options: [{ label: "Tiêu chuẩn", value: "standard" }, { label: "VIP", value: "vip" }, { label: "Đối tác", value: "partner" }], displayInTable: true },
        { fieldName: "dietary_requirements", label: "Yêu cầu ăn uống", dataType: "textarea", component: "Textarea", required: false, displayInTable: false },
        { fieldName: "registration_status", label: "Trạng thái đăng ký", dataType: "string", component: "Select", required: true, options: [{ label: "Chờ xác nhận", value: "pending" }, { label: "Đã xác nhận", value: "confirmed" }, { label: "Đã tham dự", value: "attended" }], displayInTable: true },
        { fieldName: "ticket_attachment", label: "Vé điện tử", dataType: "file", component: "FileUpload", required: false, displayInTable: false },
      ],
    },
  ],
};

export const APP_TEMPLATES: AppTemplate[] = [
  {
    id: "crm",
    name: "CRM khách hàng",
    description: "Theo dõi khách hàng và cơ hội bán hàng.",
    prompt: "Tạo ứng dụng CRM khách hàng gồm tên công ty, người liên hệ, email, số điện thoại, giai đoạn cơ hội, giá trị hợp đồng và ghi chú.",
    appSpec: crmSpec,
  },
  {
    id: "human-resources",
    name: "Quản lý nhân sự",
    description: "Quản lý hồ sơ và trạng thái nhân viên.",
    prompt: "Tạo ứng dụng quản lý nhân sự gồm họ tên, email, phòng ban, mức lương, trạng thái làm việc, ngày gia nhập và điện thoại khẩn cấp.",
    appSpec: hrSpec,
  },
  {
    id: "inventory",
    name: "Quản lý kho hàng",
    description: "Theo dõi sản phẩm và tồn kho.",
    prompt: "Tạo ứng dụng quản lý kho hàng gồm mã sản phẩm, tên hàng, danh mục, số lượng tồn, đơn giá, địa chỉ kho và ảnh sản phẩm.",
    appSpec: inventorySpec,
  },
  {
    id: "support-tickets",
    name: "Ticket hỗ trợ",
    description: "Tiếp nhận và phân công yêu cầu hỗ trợ.",
    prompt: "Tạo ứng dụng quản lý ticket hỗ trợ gồm tiêu đề, nội dung, mức độ ưu tiên, trạng thái, email người gửi và nhân viên phụ trách.",
    appSpec: supportSpec,
  },
  {
    id: "clinic",
    name: "Quản lý phòng khám",
    description: "Quản lý bệnh nhân, bác sĩ và lịch hẹn.",
    prompt: "Tạo ứng dụng quản lý phòng khám gồm tên bệnh nhân, số điện thoại, bác sĩ, ngày hẹn, triệu chứng, mức độ hài lòng và trạng thái.",
    appSpec: clinicSpec,
  },
  {
    id: "education",
    name: "Quản lý giáo dục",
    description: "Theo dõi học viên và tiến độ học tập.",
    prompt: "Tạo ứng dụng quản lý giáo dục gồm họ tên học viên, email, lớp học, điện thoại phụ huynh, môn học quan tâm, đánh giá lớp học và địa chỉ.",
    appSpec: educationSpec,
  },
  {
    id: "events",
    name: "Quản lý sự kiện",
    description: "Quản lý người tham dự và đăng ký sự kiện.",
    prompt: "Tạo ứng dụng quản lý sự kiện gồm họ tên, email, số điện thoại, loại vé, yêu cầu ăn uống, trạng thái đăng ký và vé điện tử.",
    appSpec: eventSpec,
  },
];
