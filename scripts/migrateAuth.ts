import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Bắt đầu cập nhật cấu trúc CSDL cho Auth & RBAC...");

  // 1. Tạo ENUMs
  await prisma.$executeRawUnsafe(`
    DO $$ BEGIN
      CREATE TYPE "PlatformRole" AS ENUM ('SUPER_ADMIN', 'USER');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);

  await prisma.$executeRawUnsafe(`
    DO $$ BEGIN
      CREATE TYPE "AppRole" AS ENUM ('OWNER', 'ADMIN', 'EDITOR', 'VIEWER');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  console.log("✓ Đã tạo/kiểm tra Enums: PlatformRole, AppRole");

  // 2. Tạo bảng users
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "users" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT,
      "email" TEXT NOT NULL,
      "password_hash" TEXT,
      "image" TEXT,
      "platform_role" "PlatformRole" NOT NULL DEFAULT 'USER',
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");
  `);
  console.log("✓ Đã tạo bảng users");

  // 3. Tạo bảng app_members
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "app_members" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "app_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "role" "AppRole" NOT NULL DEFAULT 'VIEWER',
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "app_members_app_id_fkey" FOREIGN KEY ("app_id") REFERENCES "app_definitions"("app_id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "app_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "app_user_unique" ON "app_members"("app_id", "user_id");
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "app_members_user_id_idx" ON "app_members"("user_id");
  `);
  console.log("✓ Đã tạo bảng app_members và các index");

  // 4. Mở rộng app_definitions
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "app_definitions" ADD COLUMN IF NOT EXISTS "owner_id" TEXT;
  `);
  await prisma.$executeRawUnsafe(`
    DO $$ BEGIN
      ALTER TABLE "app_definitions" ADD CONSTRAINT "app_definitions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  console.log("✓ Đã mở rộng bảng app_definitions (thêm owner_id)");

  // 5. Mở rộng app_data_records
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "app_data_records" ADD COLUMN IF NOT EXISTS "created_by" TEXT;
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "app_data_records" ADD COLUMN IF NOT EXISTS "updated_by" TEXT;
  `);
  console.log("✓ Đã mở rộng bảng app_data_records (thêm created_by, updated_by)");

  console.log("🎉 Hoàn tất cập nhật CSDL Auth & RBAC thành công 100%!");
}

main()
  .catch((e) => {
    console.error("Lỗi cập nhật CSDL:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

