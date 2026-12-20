import { canAccessResource } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { restoreLockedSections } from "@/lib/layout";
import type { BulletinLayout } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) return json({ error: "Bulletin not found." }, 404);
  const rows = await sql<{
    id: string;
    church_id: string;
    template_id: string | null;
    created_by: string;
    title: string;
    service_date: string | null;
    layout: BulletinLayout;
  }>("select id, church_id, template_id, created_by, title, service_date, layout from bulletins where id = $1", [id]);
  const shares = await sql(
    `select s.shared_with, u.email, u.name
     from shares s join users u on u.id = s.shared_with
     where s.resource_type = 'bulletin' and s.resource_id = $1`,
    [id],
  );
  const members = await sql(
    `select u.id, u.email, u.name from church_members m join users u on u.id = m.user_id
     where m.church_id = $1 and u.id <> $2 order by u.email`,
    [access.churchId, user.id],
  );
  return json({
    bulletin: rows[0],
    canShare: rows[0].created_by === user.id,
    shares,
    members,
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) return json({ error: "Bulletin not found." }, 404);
  const current = await sql<{ layout: BulletinLayout }>("select layout from bulletins where id = $1", [id]);
  const body = (await request.json()) as { title?: string; serviceDate?: string | null; layout?: BulletinLayout };
  if (body.title?.trim()) {
    await sql("update bulletins set title = $1, updated_at = now() where id = $2", [body.title.trim(), id]);
  }
  if (body.serviceDate !== undefined) {
    await sql("update bulletins set service_date = $1, updated_at = now() where id = $2", [body.serviceDate, id]);
  }
  if (body.layout) {
    const layout = restoreLockedSections(current[0].layout, body.layout);
    await sql("update bulletins set layout = $1::jsonb, updated_at = now() where id = $2", [
      JSON.stringify(layout),
      id,
    ]);
  }
  return json({ ok: true });
}
