import { AppHeader } from "@/components/AppHeader";
import { BulletinEditor } from "@/components/BulletinEditor";
import { SignedOut } from "@/components/SignedOut";
import { canAccessResource } from "@/lib/access";
import { getViewerFromHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { BulletinLayout } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BulletinPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getViewerFromHeaders();
  if (!user) return <SignedOut />;
  const { id } = await params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) {
    return (
      <div>
        <AppHeader user={user} />
        <main className="px-4 py-10">Bulletin not found.</main>
      </div>
    );
  }
  const rows = await sql<{ title: string; layout: BulletinLayout; created_by: string }>(
    "select title, layout, created_by from bulletins where id = $1",
    [id],
  );
  const shares = await sql<{ shared_with: string; email: string; name: string }>(
    `select s.shared_with, u.email, u.name from shares s join users u on u.id = s.shared_with
     where s.resource_type = 'bulletin' and s.resource_id = $1`,
    [id],
  );
  const members = await sql<{ id: string; email: string; name: string }>(
    `select u.id, u.email, u.name from church_members m join users u on u.id = m.user_id
     where m.church_id = $1 and u.id <> $2 order by u.email`,
    [access.churchId, user.id],
  );
  return (
    <div>
      <AppHeader user={user} />
      <BulletinEditor
        mode="bulletin"
        resourceId={id}
        title={rows[0].title}
        initialLayout={rows[0].layout}
        canShare={rows[0].created_by === user.id}
        members={members}
        shares={shares}
      />
    </div>
  );
}
