"use client";

import { useCurrentUser } from "@/lib/currentUser";

export function UserSwitcher() {
  const { user, users, loading, selectUser } = useCurrentUser();

  if (loading) {
    return <span className="subtle">Loading users…</span>;
  }

  if (users.length === 0) {
    return <span className="subtle">No users available</span>;
  }

  return (
    <div className="row">
      <label htmlFor="user-switcher" style={{ margin: 0 }}>
        Acting as
      </label>
      <select
        id="user-switcher"
        value={user?.id ?? ""}
        onChange={(event) => selectUser(event.target.value)}
        style={{ width: "auto", minWidth: 220 }}
      >
        {users.map((candidate) => (
          <option key={candidate.id} value={candidate.id}>
            {candidate.name} — {candidate.role}
          </option>
        ))}
      </select>
    </div>
  );
}
