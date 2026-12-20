import { AppHeader } from "@/components/AppHeader";
import { ChurchHome } from "@/components/ChurchHome";
import { SignedOut } from "@/components/SignedOut";
import { canAccessChurch } from "@/lib/access";
import { getViewerFromHeaders } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ChurchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getViewerFromHeaders();
  if (!user) return <SignedOut />;
  const { id } = await params;
  if (!(await canAccessChurch(user, id))) {
    return (
      <div>
        <AppHeader user={user} />
        <main className="mx-auto max-w-3xl px-4 py-10">Church not found.</main>
      </div>
    );
  }
  const churches = await sql<{ id: string; name: string; address: string; website: string; phone: string }>(
    "select id, name, address, website, phone from churches where id = $1",
    [id],
  );
  const templates = await sql<{ id: string; name: string }>(
    `select t.id, t.name from templates t
     where t.church_id = $1 and (
       t.created_by = $2 or exists (
         select 1 from shares s where s.resource_type = 'template' and s.resource_id = t.id and s.shared_with = $2
       )
     )
     order by t.updated_at desc`,
    [id, user.id],
  );
  const bulletins = await sql<{ id: string; title: string }>(
    `select b.id, b.title from bulletins b
     where b.church_id = $1 and (
       b.created_by = $2 or exists (
         select 1 from shares s where s.resource_type = 'bulletin' and s.resource_id = b.id and s.shared_with = $2
       )
     )
     order by b.updated_at desc`,
    [id, user.id],
  );
  const members = await sql<{ id: string; email: string; name: string }>(
    `select u.id, u.email, u.name from church_members m join users u on u.id = m.user_id where m.church_id = $1 order by u.email`,
    [id],
  );

  return (
    <div>
      <AppHeader user={user} />
      <ChurchHome church={churches[0]} templates={templates} bulletins={bulletins} members={members} />
    </div>
  );
}
