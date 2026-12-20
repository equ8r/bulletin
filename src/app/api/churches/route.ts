import { json, requireUser } from "@/lib/auth";
import { listVisibleChurches } from "@/lib/access";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const churches = await listVisibleChurches(user);
  return json({ churches, isSuperAdmin: user.is_super_admin });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!user.is_super_admin) return json({ error: "Only a Super Admin can create a church." }, 403);
  const body = (await request.json()) as {
    name?: string;
    address?: string;
    website?: string;
    phone?: string;
  };
  const name = body.name?.trim() ?? "";
  if (!name) return json({ error: "Church name is required." }, 400);
  const created = await sql<{ id: string }>(
    `insert into churches (name, address, website, phone, created_by)
     values ($1, $2, $3, $4, $5) returning id`,
    [name, body.address?.trim() ?? "", body.website?.trim() ?? "", body.phone?.trim() ?? "", user.id],
  );
  await sql(
    `insert into church_members (church_id, user_id, role) values ($1, $2, 'admin')`,
    [created[0].id, user.id],
  );
  return json({ id: created[0].id }, 201);
}
