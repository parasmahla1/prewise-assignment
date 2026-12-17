"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBadge, STATUS_ORDER } from "@/components/StatusBadge";
import type { RequestRecord, RequestStatus } from "@/domain/request";
import { ApiError, fetchRequests } from "@/lib/api";
import { useCurrentUser } from "@/lib/currentUser";

export default function DashboardPage() {
  const { user, users, loading: userLoading } = useCurrentUser();
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "">("");
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRequests(await fetchRequests());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userLoading) void load();
  }, [load, userLoading]);

  const visible = useMemo(
    () =>
      requests.filter(
        (request) =>
          (!statusFilter || request.status === statusFilter) &&
          (!mineOnly || request.createdBy === user?.id),
      ),
    [requests, statusFilter, mineOnly, user],
  );

  return (
    <>
      <div className="spread" style={{ marginBottom: 20 }}>
        <div>
          <h1>Requests</h1>
          <p className="subtle">
            {user ? `Signed in as ${user.name} (${user.role}).` : "Select a user to act as."}
          </p>
        </div>
        <div className="row">
          <button onClick={() => void load()} disabled={loading}>
            Refresh
          </button>
          {user?.role === "Creator" ? (
            <Link href="/requests/new" className="button-link primary">
              New request
            </Link>
          ) : null}
        </div>
      </div>

      <section className="panel">
        <div className="filters" style={{ marginBottom: 16 }}>
          <div className="field">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as RequestStatus | "")}
            >
              <option value="">All statuses</option>
              {STATUS_ORDER.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <label className="row" style={{ marginBottom: 9, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={mineOnly}
              onChange={(event) => setMineOnly(event.target.checked)}
              style={{ width: "auto" }}
            />
            <span className="subtle">Only mine</span>
          </label>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        {loading ? (
          <div className="empty">Loading requests…</div>
        ) : visible.length === 0 ? (
          <div className="empty">
            {requests.length === 0
              ? user?.role === "Creator"
                ? "No requests yet. Create one to get started."
                : "No requests have been created yet."
              : "No requests match the current filters."}
          </div>
        ) : (
          <ul className="list">
            {visible.map((request) => (
              <li key={request.id}>
                <Link href={`/requests/${request.id}`} className="card-link">
                  <div className="spread">
                    <div style={{ minWidth: 0 }}>
                      <div className="card-title">{request.title}</div>
                      <div className="clamp">{request.description}</div>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                  <div className="meta" style={{ marginTop: 8 }}>
                    <span>{request.id}</span>
                    <span>
                      by{" "}
                      {users.find((candidate) => candidate.id === request.createdBy)?.name ??
                        request.createdBy}
                    </span>
                    <span>{new Date(request.updatedAt).toLocaleString()}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Status overview</h2>
        <div className="row">
          {STATUS_ORDER.map((status) => (
            <span key={status} className="row" style={{ gap: 6 }}>
              <StatusBadge status={status} />
              <span className="subtle">
                {requests.filter((request) => request.status === status).length}
              </span>
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
