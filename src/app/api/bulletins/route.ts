import { canAccessChurch, canAccessResource } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { cloneLayout } from "@/lib/layout";
import type { BulletinLayout } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as {
    churchId?: string;
    templateId?: string;
    title?: string;
    serviceDate?: string;
  };
  const churchId = body.churchId ?? "";
  const templateId = body.templateId ?? "";
  if (!(await canAccessChurch(user, churchId))) return json({ error: "Church not found." }, 404);
  const access = await canAccessResource(user, "template", templateId);
  if (!access || access.churchId !== churchId) return json({ error: "Template not found." }, 404);
  const templates = await sql<{ layout: BulletinLayout; name: string }>(
    "select layout, name from templates where id = $1",
    [templateId],
  );
  const layout = cloneLayout(templates[0].layout);
  const title = body.title?.trim() || templates[0].name;
  const created = await sql<{ id: string }>(
    `insert into bulletins (church_id, template_id, created_by, title, service_date, layout)
     values ($1, $2, $3, $4, $5, $6::jsonb) returning id`,
    [churchId, templateId, user.id, title, body.serviceDate || null, JSON.stringify(layout)],
  );
  return json({ id: created[0].id }, 201);
}
