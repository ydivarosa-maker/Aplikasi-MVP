import { cookies } from "next/headers";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "../../lib/adminAuth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin | Safiranaila Batik",
  description: "Dashboard pengelola Safiranaila Batik.",
};

export default async function AdminPage() {
  const cookieStore = await cookies();
  const authenticated = verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value,
  );

  return authenticated ? <AdminDashboard /> : <AdminLogin />;
}
