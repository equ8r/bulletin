import { headers } from "next/headers";
import { getIdentity, requireIdentity } from "../../cursor/identity.js";
import { sql } from "./db";
import { ensureSampleChurch } from "./seed";
import type { AppUser } from "./types";

type VerifiedPerson = {
  verified: true;
  kind: "person";
  sub: string;
  email: string;
  name: string;
};

function asPerson(identity: { verified: boolean; kind?: string; sub?: string; email?: string; name?: string }): VerifiedPerson | null {
  if (!identity.verified || identity.kind !== "person" || !identity.sub) return null;
  return {
    verified: true,
    kind: "person",
    sub: identity.sub,
    email: identity.email ?? "",
    name: identity.name ?? "",
  };
}

export async function getViewerFromHeaders(): Promise<AppUser | null> {
  const identity = await getIdentity(await headers());
  const person = asPerson(identity);
  if (!person) return null;
  return ensureUser(person);
}

export async function requireUser(request: Request): Promise<AppUser | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const person = asPerson(identity);
  if (!person) {
    return Response.json({ error: "A signed-in person is required." }, { status: 403 });
  }
  return ensureUser(person);
}

export async function ensureUser(person: VerifiedPerson): Promise<AppUser> {
  const email = person.email.trim() || `${person.sub}@unknown.local`;
  const existingBySub = await sql<AppUser>("select id, identity_sub, email, name, is_super_admin from users where identity_sub = $1", [
    person.sub,
  ]);
  let user = existingBySub[0];

  if (!user && person.email) {
    const byEmail = await sql<AppUser>(
      "select id, identity_sub, email, name, is_super_admin from users where lower(email) = lower($1)",
      [person.email],
    );
    if (byEmail[0] && !byEmail[0].identity_sub) {
      const linked = await sql<AppUser>(
        "update users set identity_sub = $1, name = $2, email = $3 where id = $4 returning id, identity_sub, email, name, is_super_admin",
        [person.sub, person.name || byEmail[0].name, email, byEmail[0].id],
      );
      user = linked[0];
    }
  }

  if (!user) {
    const superCount = await sql<{ count: string }>("select count(*)::text as count from users where is_super_admin = true");
    const makeSuper = Number(superCount[0]?.count ?? 0) === 0;
    const inserted = await sql<AppUser>(
      `insert into users (identity_sub, email, name, is_super_admin)
       values ($1, $2, $3, $4)
       on conflict (identity_sub) do update set email = excluded.email, name = excluded.name
       returning id, identity_sub, email, name, is_super_admin`,
      [person.sub, email, person.name || email, makeSuper],
    );
    user = inserted[0];
  } else if (user.email !== email || user.name !== (person.name || user.name)) {
    const updated = await sql<AppUser>(
      "update users set email = $1, name = $2 where id = $3 returning id, identity_sub, email, name, is_super_admin",
      [email, person.name || user.name, user.id],
    );
    user = updated[0];
  }

  if (person.email) {
    const pending = await sql<{ id: string; church_id: string }>(
      "select id, church_id from invites where lower(email) = lower($1) and accepted_at is null",
      [person.email],
    );
    for (const invite of pending) {
      await sql(
        `insert into church_members (church_id, user_id, role)
         values ($1, $2, 'member')
         on conflict (church_id, user_id) do nothing`,
        [invite.church_id, user.id],
      );
      await sql("update invites set accepted_at = now() where id = $1", [invite.id]);
    }
  }

  if (user.is_super_admin) {
    await ensureSampleChurch(user);
  }

  return user;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}
