"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type { RequestRecord } from "@/domain/request";
import type { TransitionAction } from "@/domain/workflow";
import { availableActions, TRANSITIONS } from "@/domain/workflow";
import { ApiError, fetchRequest, transitionRequest } from "@/lib/api";
import { useCurrentUser } from "@/lib/currentUser";

const ACTION_LABELS: Record<TransitionAction, string> = {
  submit: "Submit for review",
  approve: "Approve",
  reject: "Reject",
  cancel: "Cancel request",
};

const ACTION_CLASS: Record<TransitionAction, string> = {
  submit: "primary",
  approve: "success",
  reject: "danger",
  cancel: "danger",
};

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user, users, loading: userLoading } = useCurrentUser();
  const [request, setRequest] = useState<RequestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<TransitionAction | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRequest(await fetchRequest(id));
    } catch (caught) {
      setRequest(null);
      setError(caught instanceof ApiError ? caught.message : "Failed to load request.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!userLoading) void load();
  }, [load, userLoading]);

  async function onAction(action: TransitionAction) {
    if (!user) return;
    setBusyAction(action);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await transitionRequest(id, action, user.id);
      setRequest(updated);
      setNotice(`Request moved to ${updated.status}.`);
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "Action failed.");
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return <div className="empty">Loading request…</div>;
  }

  if (error || !request) {
    return (
      <section className="panel">
        <h1>Request not found</h1>
        <p className="subtle">{error ?? "The requested record does not exist."}</p>
        <p style={{ marginTop: 16 }}>
          <Link href="/">Back to requests</Link>
        </p>
      </section>
    );
  }

  const actions = user ? availableActions(request, user) : [];
  const creator = users.find((candidate) => candidate.id === request.createdBy);
  const allowedByStatus = TRANSITIONS[request.status].map((rule) => rule.action);

  return (
    <>
      <div className="spread" style={{ marginBottom: 20 }}>
        <div>
          <h1>{request.title}</h1>
          <p className="subtle">{request.id}</p>
        </div>
        <Link href="/">Back</Link>
      </div>

      <section className="panel">
        <div className="spread" style={{ marginBottom: 16 }}>
          <StatusBadge status={request.status} />
          <div className="meta">
            <span>Created by {creator ? `${creator.name}` : request.createdBy}</span>
            <span>Updated {new Date(request.updatedAt).toLocaleString()}</span>
          </div>
        </div>

        <h2>Description</h2>
        <pre className="description">{request.description}</pre>

        <div className="meta" style={{ marginTop: 16 }}>
          <span>ID: {request.id}</span>
          <span>Created: {new Date(request.createdAt).toLocaleString()}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Actions</h2>

        {notice ? <div className="alert success" style={{ marginBottom: 12 }}>{notice}</div> : null}
        {actionError ? <div className="alert error" style={{ marginBottom: 12 }}>{actionError}</div> : null}

        {actions.length === 0 ? (
          <p className="subtle">
            {allowedByStatus.length === 0
              ? "This request is in a final state and can no longer change."
              : `Your role (${user?.role ?? "none"}) cannot perform any action on this request. Only the creator can act on their own request.`}
          </p>
        ) : (
          <div className="actions">
            {actions.map((action) => (
              <button
                key={action}
                className={ACTION_CLASS[action]}
                disabled={busyAction !== null}
                onClick={() => void onAction(action)}
              >
                {busyAction === action ? "Working…" : ACTION_LABELS[action]}
              </button>
            ))}
          </div>
        )}

        <div className="meta" style={{ marginTop: 16 }}>
          <span>Workflow: Draft → Submitted → Approved / Rejected / Cancelled</span>
        </div>
      </section>
    </>
  );
}
