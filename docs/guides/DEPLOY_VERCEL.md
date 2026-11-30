# Triển khai GenLCDP bản Beta lên Vercel + Supabase (miễn phí)

Hướng dẫn đưa GenLCDP lên Internet bằng gói miễn phí: **Vercel Hobby** chạy ứng dụng Next.js, **Supabase Free** cung cấp PostgreSQL và lưu trữ tệp, **Google AI Studio** cung cấp Gemini API.

Thời gian ước tính: 45–60 phút cho lần đầu.

---

## 0. Chuẩn bị

- Tài khoản GitHub, Vercel (đăng nhập bằng GitHub), Supabase, Google AI Studio.
- Trên máy: Node.js 20+, pnpm, mã nguồn đã chạy được `pnpm build`.
- Kiểm tra trước khi bắt đầu:

```bash
pnpm tsc --noEmit
pnpm lint
pnpm test
pnpm build
```

---

## 1. Tạo Supabase project cho production

Nên tách riêng với database đang dùng để phát triển, để dữ liệu thử không lẫn vào bản beta.

1. Supabase Dashboard → **New project**. Chọn region gần người dùng (ví dụ *Southeast Asia (Singapore)*), đặt mật khẩu database mạnh và lưu lại.
2. **Lấy chuỗi kết nối:** nút **Connect** ở đầu trang project → tab **ORMs** → **Prisma**. Sao chép hai giá trị:
   - `DATABASE_URL`: pooler **transaction mode**, port **6543**. Thêm vào cuối `?pgbouncer=true&connection_limit=1`.
   - `DIRECT_URL`: pooler **session mode**, port **5432**.
3. **Tạo bucket lưu tệp:** Storage → **New bucket** → tên `genlcdp-uploads` → bật **Public bucket**.
4. **Lấy khóa API:** Project Settings → **API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**bí mật**, không đưa vào mã nguồn hay ảnh chụp màn hình).

## 2. Khởi tạo cấu trúc bảng và tài khoản quản trị

Chạy trên máy, trỏ tạm vào database production (PowerShell):

```powershell
$env:DATABASE_URL = "<DATABASE_URL production>"
$env:DIRECT_URL   = "<DIRECT_URL production>"
pnpm prisma db push
pnpm dlx tsx scripts/seedAuth.ts
Remove-Item Env:DATABASE_URL; Remove-Item Env:DIRECT_URL
```

> **Bắt buộc làm trước khi công khai link:** người đăng ký đầu tiên trên một database trống sẽ tự động trở thành SUPER_ADMIN. Script seed tạo sẵn `admin@genlcdp.dev` để chiếm vị trí này.

Script dùng mật khẩu mặc định (ghi trong README). **Đổi ngay ở bước 5.**

## 3. Đẩy mã nguồn lên GitHub

```bash
git push origin main
```

Nên để repository ở chế độ **Private**. File `.env` đã nằm trong `.gitignore`; trước khi push, chạy `git ls-files | grep .env` để chắc chỉ có `.env.example`.

## 4. Tạo project trên Vercel

1. Vercel → **Add New → Project** → chọn repository → Framework tự nhận **Next.js**. Giữ nguyên Build Command và Install Command.
2. Mở **Environment Variables** và khai báo đủ các biến sau cho môi trường *Production* (danh sách đầy đủ trong `.env.example`):

| Biến | Giá trị |
|---|---|
| `DATABASE_URL` | Chuỗi port 6543 ở bước 1, có `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Chuỗi port 5432 ở bước 1 |
| `AUTH_SECRET` | Tạo mới bằng `npx auth secret` hoặc `openssl rand -base64 32`. **Không dùng lại giá trị của máy dev** |
| `AUTH_TRUST_HOST` | `true` |
| `GEMINI_API_KEY` | Khóa từ Google AI Studio |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `SUPABASE_STORAGE_BUCKET` | `genlcdp-uploads` |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
| `MONITORING_WEBHOOK_URL` | (Tùy chọn) Webhook kênh Discord/Slack để nhận cảnh báo lỗi |

3. Bấm **Deploy**. Sau vài phút sẽ có địa chỉ dạng `https://<ten-project>.vercel.app`.

> Thiếu biến Supabase Storage thì ứng dụng vẫn chạy nhưng **mọi thao tác tải tệp và ảnh đại diện sẽ báo lỗi**, vì Vercel không cho ghi tệp ra ổ đĩa.

## 5. Kiểm tra sau khi deploy

1. Mở `https://<domain>/api/health` → phải thấy `{"status":"ok",...}`.
2. Đăng nhập `admin@genlcdp.dev` → **Hồ sơ cá nhân → Đổi mật khẩu**. Làm tương tự với `user@genlcdp.dev` hoặc xóa tài khoản này trong trang Quản trị.
3. Chạy thử các luồng chính:
   - [ ] Đăng ký tài khoản mới (vai trò USER)
   - [ ] Tạo ứng dụng bằng prompt AI, và tạo từ template
   - [ ] Thêm, sửa, xóa bản ghi; xem Dashboard và Kanban
   - [ ] Refine ứng dụng (thêm trường) → dữ liệu cũ vẫn còn
   - [ ] Tải tệp đính kèm (≤ 4MB) và ảnh đại diện
   - [ ] Bật biểu mẫu công khai → gửi thử từ cửa sổ ẩn danh
   - [ ] Mời thành viên với vai trò VIEWER → tài khoản đó không sửa được dữ liệu
4. Vercel → project → **Settings → Cron Jobs**: phải thấy job `/api/health` chạy hằng ngày. Job này giữ cho Supabase Free không bị tạm dừng sau 7 ngày không có truy cập.

## 6. Vận hành

- **Xem lỗi:** Vercel → project → **Logs**. Nếu đã đặt `MONITORING_WEBHOOK_URL`, lỗi nghiêm trọng sẽ tự gửi về Discord/Slack.
- **Cập nhật phiên bản:** push lên nhánh `main` → Vercel tự build và deploy. Push nhánh khác sẽ tạo bản Preview riêng để thử trước.
- **Thay đổi `prisma/schema.prisma`:** chạy lại `pnpm prisma db push` với biến môi trường production như bước 2 **trước khi** deploy mã mới.
- **Sao lưu hằng tuần:** gói miễn phí không có khôi phục theo thời điểm.

  ```bash
  pg_dump "<DIRECT_URL production>" --no-owner -F c -f backup_YYYYMMDD.dump
  ```

- **Quay lại bản trước khi có sự cố:** Vercel → **Deployments** → chọn bản ổn định → **Promote to Production**.

## 7. Giới hạn của gói miễn phí

| Thành phần | Giới hạn | Ảnh hưởng |
|---|---|---|
| Gemini API (free tier) | Giới hạn lượt gọi theo phút và theo ngày | Hết quota thì mọi tính năng AI tạm lỗi tới khi quota được làm mới. Dữ liệu gửi qua gói miễn phí có thể được Google dùng để cải thiện mô hình, nên dặn người dùng beta không nhập dữ liệu nhạy cảm |
| Supabase Free | 500MB database, 1GB lưu tệp, tạm dừng sau 7 ngày không truy cập | Đủ cho beta; cron hằng ngày ngăn việc tạm dừng |
| Vercel Hobby | Chỉ dùng phi thương mại; mỗi request tối đa ~4.5MB | Tệp tải lên giới hạn 4MB |
| Giới hạn tần suất | Lưu trong bộ nhớ từng instance | Chống spam ở mức cơ bản; cần Upstash Redis nếu muốn chặt chẽ |

## Xử lý sự cố thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Build lỗi `Environment variable not found: DIRECT_URL` | Chưa khai báo `DIRECT_URL` trên Vercel |
| Lỗi `prepared statement "s0" already exists` | `DATABASE_URL` thiếu `?pgbouncer=true` |
| Đăng nhập xong bị đẩy về `/login` liên tục | Thiếu `AUTH_SECRET` hoặc `AUTH_TRUST_HOST` |
| Tạo app bằng AI báo hết thời gian chờ | Gemini chậm hoặc hết quota; thử lại sau, kiểm tra quota tại Google AI Studio |
| Tải tệp báo "chưa cấu hình kho lưu trữ" | Thiếu `NEXT_PUBLIC_SUPABASE_URL` hoặc `SUPABASE_SERVICE_ROLE_KEY` |
| Tải tệp báo lỗi lưu đám mây | Bucket chưa tạo, sai tên, hoặc chưa bật Public |
| `/api/health` trả về 503 | Sai chuỗi kết nối, hoặc project Supabase đang bị tạm dừng (vào Dashboard bấm Restore) |
