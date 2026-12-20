import { canAccessResource, isChurchMember } from "@/lib/access";
import { json, requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) return json({ error: "Bulletin not found." }, 404);
  if (access.createdBy !== user.id) return json({ error: "Only the creator can share this bulletin." }, 403);
  const body = (await request.json()) as { userId?: string };
  const targetId = body.userId ?? "";
  if (!targetId || targetId === user.id) return json({ error: "Choose another church member." }, 400);
  if (!(await isChurchMember(targetId, access.churchId))) {
    return json({ error: "That person is not a member of this church." }, 400);
  }
  await sql(
    `insert into shares (resource_type, resource_id, church_id, shared_with, shared_by)
     values ('bulletin', $1, $2, $3, $4)
     on conflict (resource_type, resource_id, shared_with) do nothing`,
    [id, access.churchId, targetId, user.id],
  );
  return json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) return json({ error: "Bulletin not found." }, 404);
  if (access.createdBy !== user.id) return json({ error: "Only the creator can change sharing." }, 403);
  const body = (await request.json()) as { userId?: string };
  await sql(
    "delete from shares where resource_type = 'bulletin' and resource_id = $1 and shared_with = $2",
    [id, body.userId ?? ""],
  );
  return json({ ok: true });
}
