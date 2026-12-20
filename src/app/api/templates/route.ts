import { canAccessChurch } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { emptyLayout } from "@/lib/layout";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as { churchId?: string; name?: string };
  const churchId = body.churchId ?? "";
  if (!(await canAccessChurch(user, churchId))) return json({ error: "Church not found." }, 404);
  const name = body.name?.trim() || "Untitled template";
  const created = await sql<{ id: string }>(
    `insert into templates (church_id, created_by, name, layout)
     values ($1, $2, $3, $4::jsonb) returning id`,
    [churchId, user.id, name, JSON.stringify(emptyLayout())],
  );
  return json({ id: created[0].id }, 201);
}
