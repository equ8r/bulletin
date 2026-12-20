"use client";

import { useState } from "react";

export function SharePanel({
  kind,
  resourceId,
  canShare,
  members,
  shares,
}: {
  kind: "template" | "bulletin";
  resourceId: string;
  canShare: boolean;
  members: { id: string; email: string; name: string }[];
  shares: { shared_with: string; email: string; name: string }[];
}) {
  const [userId, setUserId] = useState(members[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [currentShares, setCurrentShares] = useState(shares);

  if (!canShare) {
    return <p className="text-sm text-[var(--ink)]/70">Shared with you. Only the creator can change sharing.</p>;
  }

  async function share() {
    const response = await fetch(`/api/${kind}s/${resourceId}/share`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "Could not share.");
      return;
    }
    const member = members.find((item) => item.id === userId);
    if (member) {
      setCurrentShares((list) =>
        list.some((item) => item.shared_with === member.id)
          ? list
          : [...list, { shared_with: member.id, email: member.email, name: member.name }],
      );
    }
    setMessage("Shared with that church member.");
  }

  return (
    <div className="rounded border border-[var(--rule)] bg-white p-3">
      <h3 className="font-medium">Share with this church</h3>
      <div className="mt-2 grid gap-2">
        <select className="w-full min-w-0 rounded border border-[var(--rule)] px-2 py-1 text-sm" value={userId} onChange={(e) => setUserId(e.target.value)}>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.email}
            </option>
          ))}
        </select>
        <button className="rounded bg-[var(--navy)] px-3 py-1 text-sm text-white" type="button" onClick={share} disabled={!userId}>
          Share
        </button>
      </div>
      <ul className="mt-2 text-sm">
        {currentShares.map((shareItem) => (
          <li key={shareItem.shared_with}>
            {shareItem.name} · {shareItem.email}
          </li>
        ))}
      </ul>
      {members.length === 0 ? <p className="mt-2 text-sm">Invite another church member before sharing.</p> : null}
      {message ? <p className="mt-2 text-sm">{message}</p> : null}
    </div>
  );
}
