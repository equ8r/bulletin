import { canAccessChurch } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!(await canAccessChurch(user, id))) return json({ error: "Church not found." }, 404);
  const churches = await sql("select id, name, address, website, phone from churches where id = $1", [id]);
  const members = await sql(
    `select u.id, u.email, u.name, m.role
     from church_members m join users u on u.id = m.user_id
     where m.church_id = $1
     order by u.email`,
    [id],
  );
  const invites = user.is_super_admin
    ? await sql(
        `select id, email, created_at, accepted_at from invites where church_id = $1 order by created_at desc`,
        [id],
      )
    : [];
  const templates = await sql(
    `select t.id, t.name, t.created_by, t.updated_at
     from templates t
     where t.church_id = $1 and (
       t.created_by = $2 or exists (
         select 1 from shares s where s.resource_type = 'template' and s.resource_id = t.id and s.shared_with = $2
       )
     )
     order by t.updated_at desc`,
    [id, user.id],
  );
  const bulletins = await sql(
    `select b.id, b.title, b.service_date, b.template_id, b.created_by, b.updated_at
     from bulletins b
     where b.church_id = $1 and (
       b.created_by = $2 or exists (
         select 1 from shares s where s.resource_type = 'bulletin' and s.resource_id = b.id and s.shared_with = $2
       )
     )
     order by b.updated_at desc`,
    [id, user.id],
  );
  return json({ church: churches[0], members, invites, templates, bulletins });
}
