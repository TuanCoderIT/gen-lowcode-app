# GenLCDP - Nền tảng Low-Code Tạo sinh (Generative Low-Code Development Platform)

GenLCDP là nền tảng tạo và vận hành ứng dụng quản trị dữ liệu tự động bằng ngôn ngữ tự nhiên dành cho Citizen Developers. Nền tảng hoạt động theo kiến trúc **Schema-driven Engine**: AI sinh cấu trúc Application Specification (JSON) tuân theo Zod schema, và Runtime Engine phía Client tự động dựng Form, Table, Dashboard, Kanban cùng các quy trình nghiệp vụ tương ứng mà không sinh code tĩnh tự do.

---

## 🚀 Bắt đầu nhanh (Quick Start)

### 1. Cài đặt môi trường
Dự án yêu cầu **Node.js 20+** và **pnpm**:

```bash
# Cài đặt dependencies
pnpm install

# Khởi tạo cơ sở dữ liệu Prisma
pnpm prisma generate
pnpm prisma db push

# Khởi tạo tài khoản mẫu (Super Admin & Demo Citizen Dev)
pnpm tsx scripts/seedAuth.ts
```

### 2. Chạy môi trường phát triển
```bash
pnpm dev
```
Truy cập [http://localhost:3000](http://localhost:3000) trên trình duyệt.

### 3. Tài khoản demo mặc định
| Vai trò | Email | Mật khẩu mặc định |
| :--- | :--- | :--- |
| **Super Admin** | `admin@genlcdp.dev` | `Admin@123456` |
| **Citizen Dev** | `user@genlcdp.dev` | `User@123456` |

---

## 🛠️ Công nghệ cốt lõi (Tech Stack)

- **Framework**: [Next.js 15 (App Router)](https://nextjs.org/) & React 19
- **Ngôn ngữ**: TypeScript 5 (Strict Mode, 100% Type-safe)
- **Database & ORM**: PostgreSQL (JSONB Data Records) + [Prisma ORM](https://www.prisma.io/)
- **Xác thực & Phân quyền**: NextAuth.js v5 (Auth.js) + RBAC đa cấp (OWNER, ADMIN, EDITOR, VIEWER)
- **Schema & Validation**: [Zod 3/4](https://zod.dev/) + React Hook Form + Dynamic Runtime Zod Validation
- **Trí tuệ nhân tạo (AI)**: Vercel AI SDK + Google Gemini API (`@ai-sdk/google`)
- **UI & Styling**: Tailwind CSS 4, shadcn/ui primitives, Radix UI, Lucide Icons, Recharts

---

## 📚 Hệ thống Tài liệu Dự án (Documentation)

Hệ thống tài liệu chi tiết được tổ chức khoa học trong thư mục [`docs/`](./docs):

### 1. Dành cho Nhà phát triển & Vận hành
- 📖 [**Cẩm nang Lập trình viên (Developer Guide)**](./docs/guides/DEVELOPER_GUIDE.md): Kiến trúc Clean Architecture, vòng đời AppSpec, cách tạo Component & Field mới, cơ chế bảo mật và RBAC.
- 📐 [**Đặc tả Thiết kế Kỹ thuật (Technical Design Spec)**](./docs/specs/technical_design_spec.md): Thiết kế chi tiết hệ thống, luồng dữ liệu JSONB, thuật toán validation runtime và tương thích ngược.
- 📜 [**Quy tắc Kiến trúc Bất biến (Architecture Rules)**](./RULES.md): Bản hợp đồng kiến trúc bất di bất dịch của GenLCDP.
- 🤖 [**Sổ tay AI Agent Orchestration**](./AGENTS.md): Bản đồ module, quyền sở hữu file và quy trình điều phối sub-agents.

### 2. Dành cho Người dùng cuối & Quản lý
- 👤 [**Hướng dẫn Sử dụng (User Guide)**](./docs/guides/USER_GUIDE.md): Hướng dẫn Citizen Developer tạo ứng dụng bằng prompt, quản trị dữ liệu, phân quyền thành viên, xuất/nhập Excel và chia sẻ form công khai.
- 📊 [**Tiến độ Dự án (Project Progress)**](./docs/progress/PROJECT_PROGRESS.md): Nhật ký các mốc tính năng đã hoàn thiện và báo cáo kiểm thử.

---

## 📁 Cấu trúc Thư mục Chuẩn (Clean Architecture)

```text
gen-lowcode-app/
├── app/                  # Next.js App Router (Routing, Layouts, API endpoints)
├── components/           # Giao diện & Runtime Engine
│   ├── ui/               # shadcn/ui primitives (button, dialog, input...)
│   ├── dynamic/          # Dynamic Low-code Runtime (Form, Table, Dashboard, Kanban...)
│   └── shared/           # Component dùng chung (TemplateGallery...)
├── server/               # Server-only Domain (Bảo mật, Node.js runtime)
│   ├── actions/          # Next.js Server Actions (AI, runtime CRUD, members...)
│   ├── db/               # Prisma singleton client
│   ├── security/         # NextAuth configuration (auth.ts), RBAC & Rate Limiter
│   └── services/         # Logger, Trigger Webhook
├── lib/                  # Shared domain logic (Zod schemas, pure utilities, locale)
├── types/                # Centralized TypeScript definitions (@/types)
├── docs/                 # Tài liệu kỹ thuật, cẩm nang và sơ đồ
├── prisma/               # Prisma Schema & Migrations
├── public/               # Public assets (manifest.json, favicon)
└── scripts/              # Migration & Seed scripts (seedAuth.ts, migrateAuth.ts)
```

---

## 🧪 Kiểm tra & Đóng gói (Commands)

```bash
# Kiểm tra toàn vẹn kiểu dữ liệu
pnpm tsc --noEmit

# Kiểm tra quy chuẩn mã nguồn ESLint
pnpm lint

# Đóng gói sản phẩm (Production Build)
pnpm build
```
