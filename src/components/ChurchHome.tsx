"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Church = { id: string; name: string; address: string; website: string; phone: string };

export function ChurchHome({
  church,
  templates,
  bulletins,
  members,
}: {
  church: Church;
  templates: { id: string; name: string }[];
  bulletins: { id: string; title: string }[];
  members: { id: string; email: string; name: string }[];
}) {
  const router = useRouter();
  const [templateName, setTemplateName] = useState("New template");
  const [bulletinTitle, setBulletinTitle] = useState("This week's bulletin");
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [error, setError] = useState("");

  async function createTemplate(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/templates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ churchId: church.id, name: templateName }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not create the template.");
      return;
    }
    router.push(`/templates/${data.id}`);
  }

  async function createBulletin(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/bulletins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ churchId: church.id, templateId, title: bulletinTitle }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not create the bulletin.");
      return;
    }
    router.push(`/bulletins/${data.id}`);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl text-[var(--navy)]">{church.name}</h1>
      <p className="mt-2">{church.address}</p>
      <p>{church.phone}</p>
      {church.website.startsWith("https://") || church.website.startsWith("http://") ? (
        <p>
          <a className="text-[var(--navy)] underline" href={church.website}>
            {church.website}
          </a>
        </p>
      ) : church.website ? (
        <p>{church.website}</p>
      ) : null}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
          <h2 className="font-serif text-2xl">Templates</h2>
          <ul className="mt-3 grid gap-2">
            {templates.map((template) => (
              <li key={template.id}>
                <Link className="text-[var(--navy)] hover:underline" href={`/templates/${template.id}`}>
                  {template.name}
                </Link>
              </li>
            ))}
          </ul>
          <form onSubmit={createTemplate} className="mt-4 flex gap-2">
            <input className="flex-1 rounded border border-[var(--rule)] px-3 py-2" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
            <button className="rounded bg-[var(--navy)] px-3 py-2 text-white" type="submit">
              New template
            </button>
          </form>
        </section>
        <section className="rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
          <h2 className="font-serif text-2xl">Bulletins</h2>
          <ul className="mt-3 grid gap-2">
            {bulletins.map((bulletin) => (
              <li key={bulletin.id}>
                <Link className="text-[var(--navy)] hover:underline" href={`/bulletins/${bulletin.id}`}>
                  {bulletin.title}
                </Link>
              </li>
            ))}
          </ul>
          <form onSubmit={createBulletin} className="mt-4 grid gap-2">
            <input className="rounded border border-[var(--rule)] px-3 py-2" value={bulletinTitle} onChange={(e) => setBulletinTitle(e.target.value)} />
            <select className="rounded border border-[var(--rule)] px-3 py-2" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
            <button className="rounded bg-[var(--navy)] px-3 py-2 text-white" type="submit" disabled={!templateId}>
              New bulletin from template
            </button>
          </form>
        </section>
      </div>
      <section className="mt-6 rounded-lg border border-[var(--rule)] bg-[var(--panel)] p-5">
        <h2 className="font-serif text-xl">Church members</h2>
        <ul className="mt-2 text-sm">
          {members.map((member) => (
            <li key={member.id}>
              {member.name} · {member.email}
            </li>
          ))}
        </ul>
      </section>
      {error ? <p className="mt-4 text-red-800">{error}</p> : null}
    </main>
  );
}
