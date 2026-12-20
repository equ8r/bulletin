import { sql } from "./db";
import { sampleTemplateLayout, SAMPLE_CHURCH } from "./sample";
import type { AppUser } from "./types";

export async function ensureSampleChurch(user: AppUser): Promise<void> {
  const existing = await sql<{ id: string }>("select id from churches where name = $1", [SAMPLE_CHURCH.name]);
  let churchId = existing[0]?.id;
  if (!churchId) {
    const created = await sql<{ id: string }>(
      `insert into churches (name, address, website, phone, created_by)
       values ($1, $2, $3, $4, $5)
       returning id`,
      [SAMPLE_CHURCH.name, SAMPLE_CHURCH.address, SAMPLE_CHURCH.website, SAMPLE_CHURCH.phone, user.id],
    );
    churchId = created[0].id;
  }

  await sql(
    `insert into church_members (church_id, user_id, role)
     values ($1, $2, 'admin')
     on conflict (church_id, user_id) do nothing`,
    [churchId, user.id],
  );

  const templates = await sql<{ id: string }>("select id from templates where church_id = $1 limit 1", [churchId]);
  if (templates.length === 0) {
    const layout = sampleTemplateLayout();
    const template = await sql<{ id: string }>(
      `insert into templates (church_id, created_by, name, layout)
       values ($1, $2, $3, $4::jsonb)
       returning id`,
      [churchId, user.id, "Sunday bulletin", JSON.stringify(layout)],
    );
    await sql(
      `insert into bulletins (church_id, template_id, created_by, title, service_date, layout)
       values ($1, $2, $3, $4, $5, $6::jsonb)`,
      [churchId, template[0].id, user.id, "Sample Sunday bulletin", null, JSON.stringify(layout)],
    );
  }
}
