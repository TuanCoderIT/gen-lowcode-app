import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Bắt đầu khởi tạo tài khoản mẫu (Auth Seed)...");

  const adminPasswordHash = await bcrypt.hash("Admin@123456", 10);
  const userPasswordHash = await bcrypt.hash("User@123456", 10);

  // 1. Tạo hoặc cập nhật Super Admin
  const admin = await prisma.user.upsert({
    where: { email: "admin@genlcdp.dev" },
    update: {
      name: "Nguyễn Quản Trị",
      passwordHash: adminPasswordHash,
      platformRole: "SUPER_ADMIN",
      image: "https://api.dicebear.com/7.x/initials/svg?seed=Admin&backgroundColor=1e293b,0f172a",
    },
    create: {
      name: "Nguyễn Quản Trị",
      email: "admin@genlcdp.dev",
      passwordHash: adminPasswordHash,
      platformRole: "SUPER_ADMIN",
      image: "https://api.dicebear.com/7.x/initials/svg?seed=Admin&backgroundColor=1e293b,0f172a",
    },
  });
  console.log("✓ Đã khởi tạo Super Admin:", admin.email);

  // 2. Tạo hoặc cập nhật Citizen Developer User
  const devUser = await prisma.user.upsert({
    where: { email: "user@genlcdp.dev" },
    update: {
      name: "Trần Doanh Nghiệp",
      passwordHash: userPasswordHash,
      platformRole: "USER",
      image: "https://api.dicebear.com/7.x/initials/svg?seed=User&backgroundColor=2563eb,3b82f6",
    },
    create: {
      name: "Trần Doanh Nghiệp",
      email: "user@genlcdp.dev",
      passwordHash: userPasswordHash,
      platformRole: "USER",
      image: "https://api.dicebear.com/7.x/initials/svg?seed=User&backgroundColor=2563eb,3b82f6",
    },
  });
  console.log("✓ Đã khởi tạo Citizen Dev User:", devUser.email);

  // 3. Liên kết các ứng dụng cũ đang chưa có Owner với tài khoản Admin
  const unownedApps = await prisma.appDefinition.findMany({
    where: { ownerId: null },
  });

  for (const app of unownedApps) {
    await prisma.appDefinition.update({
      where: { id: app.id },
      data: { ownerId: admin.id },
    });

    await prisma.appMember.upsert({
      where: {
        app_user_unique: {
          appId: app.appId,
          userId: admin.id,
        },
      },
      update: { role: "OWNER" },
      create: {
        appId: app.appId,
        userId: admin.id,
        role: "OWNER",
      },
    });
  }
  console.log(`✓ Đã liên kết ${unownedApps.length} ứng dụng cũ với Super Admin.`);

  console.log("🎉 Seed tài khoản hoàn tất thành công 100%!");
}

main()
  .catch((e) => {
    console.error("Lỗi seed tài khoản:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

