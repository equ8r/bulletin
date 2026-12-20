import { json, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  return json({
    id: user.id,
    email: user.email,
    name: user.name,
    isSuperAdmin: user.is_super_admin,
  });
}
