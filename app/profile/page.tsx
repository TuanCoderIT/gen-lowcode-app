import { redirect } from "next/navigation";
import { auth } from "@/server/security/auth";
import { getMyProfileAction } from "@/server/actions/profileActions";
import { ProfileClientView } from "@/components/profile/ProfileClientView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Hồ sơ cá nhân | GenLCDP",
  description: "Cập nhật thông tin tài khoản, ảnh đại diện và xem thống kê cá nhân",
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile");
  }

  const res = await getMyProfileAction();
  if (!res.success || !res.data) {
    redirect("/");
  }

  return <ProfileClientView initialData={res.data} />;
}

