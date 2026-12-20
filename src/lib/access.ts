import { sql } from "./db";
import type { AppUser, ResourceKind } from "./types";

export async function isChurchMember(userId: string, churchId: string): Promise<boolean> {
  const rows = await sql("select 1 from church_members where church_id = $1 and user_id = $2", [churchId, userId]);
  return rows.length > 0;
}

export async function canAccessChurch(user: AppUser, churchId: string): Promise<boolean> {
  if (user.is_super_admin) return isChurchMember(user.id, churchId);
  return isChurchMember(user.id, churchId);
}

export async function canAccessResource(
  user: AppUser,
  kind: ResourceKind,
  resourceId: string,
): Promise<{ churchId: string; createdBy: string } | null> {
  const table = kind === "template" ? "templates" : "bulletins";
  const rows = await sql<{ church_id: string; created_by: string }>(
    `select church_id, created_by from ${table} where id = $1`,
    [resourceId],
  );
  const row = rows[0];
  if (!row) return null;
  if (row.created_by === user.id) return { churchId: row.church_id, createdBy: row.created_by };
  const shared = await sql(
    "select 1 from shares where resource_type = $1 and resource_id = $2 and shared_with = $3",
    [kind, resourceId, user.id],
  );
  if (shared.length > 0 && (await isChurchMember(user.id, row.church_id))) {
    return { churchId: row.church_id, createdBy: row.created_by };
  }
  return null;
}

export async function listVisibleChurches(user: AppUser) {
  return sql<{ id: string; name: string; address: string; website: string; phone: string }>(
    `select c.id, c.name, c.address, c.website, c.phone
     from churches c
     join church_members m on m.church_id = c.id
     where m.user_id = $1
     order by c.name`,
    [user.id],
  );
}
