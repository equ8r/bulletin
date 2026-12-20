import { AppHeader } from "@/components/AppHeader";
import { AdminPanel } from "@/components/AdminPanel";
import { SignedOut } from "@/components/SignedOut";
import { listVisibleChurches } from "@/lib/access";
import { getViewerFromHeaders } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getViewerFromHeaders();
  if (!user) return <SignedOut />;
  if (!user.is_super_admin) {
    return (
      <div>
        <AppHeader user={user} />
        <main className="mx-auto max-w-3xl px-4 py-10">Only a Super Admin can open this page.</main>
      </div>
    );
  }
  const churches = await listVisibleChurches(user);
  return (
    <div>
      <AppHeader user={user} />
      <AdminPanel churches={churches} />
    </div>
  );
}
