"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { REQUEST_STATUSES, type RequestRecord, type RequestStatus } from "@/domain/request";
import { ApiError, fetchRequests } from "@/lib/api";
import { useCurrentUser } from "@/lib/currentUser";

export default function RequestsPage() {
  const { user, users, loading: userLoading } = useCurrentUser();
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "">("");
  const [mineOnly, setMineOnly] = useState(false);
  const [search, setSearch] = useState("");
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

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter(
      (request) =>
        (!statusFilter || request.status === statusFilter) &&
        (!mineOnly || request.createdBy === user?.id) &&
        (!term ||
          request.title.toLowerCase().includes(term) ||
          request.description.toLowerCase().includes(term) ||
          request.id.toLowerCase().includes(term)),
    );
  }, [requests, statusFilter, mineOnly, user, search]);

  const filtered = Boolean(statusFilter || mineOnly || search.trim());

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Requests</h1>
          <p className="muted">
            {user ? `Acting as ${user.name} (${user.role})` : "Select a user to act as"}
          </p>
        </div>
        {user?.role === "Creator" ? (
          <Link href="/requests/new" className="btn primary">
            New request
          </Link>
        ) : null}
      </div>

      {error ? <div className="alert error" style={{ marginBottom: 12 }}>{error}</div> : null}

      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          aria-label="Search requests"
          placeholder="Search title, description, or ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as RequestStatus | "")}
        >
          <option value="">All statuses</option>
          {REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={mineOnly}
            onChange={(event) => setMineOnly(event.target.checked)}
          />
          Only mine
        </label>
        <span className="spacer" />
        <button className="btn" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="state-panel">
          <p>Loading requests…</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="state-panel">
          <p>
            {requests.length === 0
              ? "No requests yet."
              : "No requests match the current filters."}
          </p>
          {requests.length === 0 && user?.role === "Creator" ? (
            <Link href="/requests/new" className="btn primary">
              Create the first request
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="request-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Status</th>
                  <th>Created by</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <Link href={`/requests/${request.id}`} className="request-title">
                        {request.title}
                      </Link>
                      <div className="request-desc">{request.description}</div>
                      <div className="request-id">{request.id}</div>
                    </td>
                    <td>
                      <StatusBadge status={request.status} />
                    </td>
                    <td>
                      {users.find((candidate) => candidate.id === request.createdBy)?.name ??
                        request.createdBy}
                    </td>
                    <td className="nowrap">
                      {new Date(request.updatedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 10 }}>
            Showing {visible.length} of {requests.length} request
            {requests.length === 1 ? "" : "s"}
            {filtered ? " (filtered)" : ""}.
          </p>
        </>
      )}
    </>
  );
}
