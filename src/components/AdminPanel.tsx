"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type { Church } from "@/lib/types";

export function AdminPanel({ churches }: { churches: Church[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [phone, setPhone] = useState("");
  const [churchId, setChurchId] = useState(churches[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function createChurch(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/churches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, address, website, phone }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Could not create the church.");
      return;
    }
    setMessage("Church created.");
    setName("");
    setAddress("");
    setWebsite("");
    setPhone("");
    router.refresh();
  }

  async function invite(event: FormEvent) {
    event.preventDefault();
    const response = await fetch(`/api/churches/${churchId}/invites`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Could not invite that user.");
      return;
    }
    setMessage(data.status === "added" ? "User added to the church." : "Invite saved. They will join when they sign in.");
    setEmail("");
    router.refresh();
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-2">
      <section className="rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
        <h1 className="font-serif text-2xl text-[var(--navy)]">Create a church</h1>
        <form onSubmit={createChurch} className="mt-4 grid gap-3">
          <input className="rounded border border-[var(--rule)] px-3 py-2" placeholder="Church name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="rounded border border-[var(--rule)] px-3 py-2" placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <input className="rounded border border-[var(--rule)] px-3 py-2" placeholder="Website" value={website} onChange={(e) => setWebsite(e.target.value)} />
          <input className="rounded border border-[var(--rule)] px-3 py-2" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <button className="rounded bg-[var(--navy)] px-4 py-2 text-white" type="submit">
            Create church
          </button>
        </form>
      </section>
      <section className="rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
        <h2 className="font-serif text-2xl text-[var(--navy)]">Invite a user</h2>
        <form onSubmit={invite} className="mt-4 grid gap-3">
          <select className="rounded border border-[var(--rule)] px-3 py-2" value={churchId} onChange={(e) => setChurchId(e.target.value)}>
            {churches.map((church) => (
              <option key={church.id} value={church.id}>
                {church.name}
              </option>
            ))}
          </select>
          <input className="rounded border border-[var(--rule)] px-3 py-2" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="rounded bg-[var(--navy)] px-4 py-2 text-white" type="submit" disabled={!churchId}>
            Send invite
          </button>
        </form>
        {message ? <p className="mt-4 text-sm">{message}</p> : null}
        <ul className="mt-6 grid gap-2 text-sm">
          {churches.map((church) => (
            <li key={church.id}>
              <Link href={`/churches/${church.id}`} className="text-[var(--navy)] hover:underline">
                {church.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
