import { canAccessResource } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { renderBulletinPdf } from "@/lib/pdf";
import type { BulletinLayout } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const access = await canAccessResource(user, "bulletin", id);
  if (!access) return jsonError();
  const rows = await sql<{ title: string; layout: BulletinLayout }>(
    "select title, layout from bulletins where id = $1",
    [id],
  );
  const pdf = await renderBulletinPdf(rows[0].layout);
  const filename = `${rows[0].title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "bulletin"}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
    },
  });
}

function jsonError() {
  return Response.json({ error: "Bulletin not found." }, { status: 404, headers: { "cache-control": "private, no-store" } });
}
