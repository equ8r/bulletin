import { canAccessResource } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { BulletinLayout } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "template", id);
  if (!access) return json({ error: "Template not found." }, 404);
  const rows = await sql<{
    id: string;
    church_id: string;
    created_by: string;
    name: string;
    layout: BulletinLayout;
  }>("select id, church_id, created_by, name, layout from templates where id = $1", [id]);
  const shares = await sql(
    `select s.shared_with, u.email, u.name
     from shares s join users u on u.id = s.shared_with
     where s.resource_type = 'template' and s.resource_id = $1`,
    [id],
  );
  const members = await sql(
    `select u.id, u.email, u.name from church_members m join users u on u.id = m.user_id
     where m.church_id = $1 and u.id <> $2 order by u.email`,
    [access.churchId, user.id],
  );
  return json({
    template: rows[0],
    canShare: rows[0].created_by === user.id,
    shares,
    members,
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "template", id);
  if (!access) return json({ error: "Template not found." }, 404);
  const body = (await request.json()) as { name?: string; layout?: BulletinLayout };
  if (body.name?.trim()) {
    await sql("update templates set name = $1, updated_at = now() where id = $2", [body.name.trim(), id]);
  }
  if (body.layout) {
    await sql("update templates set layout = $1::jsonb, updated_at = now() where id = $2", [
      JSON.stringify(body.layout),
      id,
    ]);
  }
  return json({ ok: true });
}
