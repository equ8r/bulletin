import Link from "next/link";
import type { AppUser } from "@/lib/types";

export function AppHeader({ user }: { user: AppUser }) {
  return (
    <header className="border-b border-[var(--rule)] bg-[var(--navy)] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-serif text-xl tracking-wide">
          Church Bulletin
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:underline">
            Churches
          </Link>
          {user.is_super_admin ? (
            <Link href="/admin" className="hover:underline">
              Super Admin
            </Link>
          ) : null}
          <span className="text-white/80">{user.name || user.email}</span>
        </nav>
      </div>
    </header>
  );
}
