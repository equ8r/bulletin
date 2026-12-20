import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { SignedOut } from "@/components/SignedOut";
import { listVisibleChurches } from "@/lib/access";
import { getViewerFromHeaders } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getViewerFromHeaders();
  if (!user) return <SignedOut />;
  const churches = await listVisibleChurches(user);

  return (
    <div>
      <AppHeader user={user} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl text-[var(--navy)]">Your churches</h1>
            <p className="mt-2 text-[var(--ink)]/80">
              Open a church to edit templates, prepare this week&apos;s bulletin, and export a print-ready PDF.
            </p>
          </div>
          {user.is_super_admin ? (
            <Link href="/admin" className="rounded bg-[var(--navy)] px-4 py-2 text-sm text-white">
              Create a church
            </Link>
          ) : null}
        </div>
        <ul className="mt-8 grid gap-4">
          {churches.map((church) => (
            <li key={church.id} className="rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
              <Link href={`/churches/${church.id}`} className="font-serif text-2xl text-[var(--navy)] hover:underline">
                {church.name}
              </Link>
              <p className="mt-2 text-sm">{church.address}</p>
              <p className="text-sm">{church.phone}</p>
            </li>
          ))}
          {churches.length === 0 ? (
            <li className="rounded-lg border border-dashed border-[var(--rule)] p-8 text-center">
              You do not belong to a church yet. Ask a Super Admin for an invite.
            </li>
          ) : null}
        </ul>
      </main>
    </div>
  );
}
