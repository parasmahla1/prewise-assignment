"use client";

import { useCurrentUser } from "@/lib/currentUser";

export function UserSwitcher() {
  const { user, users, loading, selectUser } = useCurrentUser();

  if (loading) {
    return <span className="muted">Loading users…</span>;
  }

  if (users.length === 0) {
    return <span className="muted">No users available</span>;
  }

  return (
    <label className="row" style={{ fontWeight: 500, color: "var(--muted)" }}>
      Acting as
      <select
        value={user?.id ?? ""}
        onChange={(event) => selectUser(event.target.value)}
        style={{ width: "auto", minWidth: 190 }}
      >
        {users.map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {candidate.name} — {candidate.role}
          </option>
        ))}
      </select>
    </label>
  );
}
