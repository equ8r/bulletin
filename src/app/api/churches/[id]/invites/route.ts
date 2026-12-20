import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!user.is_super_admin) return json({ error: "Only a Super Admin can invite users." }, 403);
  const { id } = await context.params;
  const church = await sql("select id from churches where id = $1", [id]);
  if (!church[0]) return json({ error: "Church not found." }, 404);
  const body = (await request.json()) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email || !email.includes("@")) return json({ error: "A valid email is required." }, 400);

  const existing = await sql<{ id: string }>("select id from users where lower(email) = $1", [email]);
  if (existing[0]) {
    await sql(
      `insert into church_members (church_id, user_id, role)
       values ($1, $2, 'member')
       on conflict (church_id, user_id) do nothing`,
      [id, existing[0].id],
    );
    return json({ status: "added", userId: existing[0].id });
  }

  await sql(
    `insert into users (identity_sub, email, name, is_super_admin)
     values (null, $1, $1, false)`,
    [email],
  );
  const createdUser = await sql<{ id: string }>("select id from users where lower(email) = $1", [email]);
  await sql(
    `insert into church_members (church_id, user_id, role)
     values ($1, $2, 'member')
     on conflict (church_id, user_id) do nothing`,
    [id, createdUser[0].id],
  );
  await sql(
    `insert into invites (church_id, email, invited_by) values ($1, $2, $3)`,
    [id, email, user.id],
  );
  return json({ status: "invited", userId: createdUser[0].id }, 201);
}
