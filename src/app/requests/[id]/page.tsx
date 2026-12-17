"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type { RequestRecord } from "@/domain/request";
import { availableActions, type TransitionAction } from "@/domain/workflow";
import { ApiError, fetchRequest, transitionRequest } from "@/lib/api";
import { useCurrentUser } from "@/lib/currentUser";

const ACTION_LABELS: Record<TransitionAction, string> = {
  submit: "Submit for review",
  approve: "Approve",
  reject: "Reject",
  cancel: "Cancel request",
};

const ACTION_CLASSES: Record<TransitionAction, string> = {
  submit: "btn primary",
  approve: "btn primary",
  reject: "btn danger",
  cancel: "btn danger",
};

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, users, loading: userLoading } = useCurrentUser();
  const [request, setRequest] = useState<RequestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  async function runAction(action: TransitionAction) {
    if (!user) return;
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await transitionRequest(id, action, user.id);
      setRequest(updated);
      setNotice(`Request is now ${updated.status}.`);
    } catch (caught) {
      setActionError(caught instanceof ApiError ? caught.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="state-panel">
        <p>Loading request…</p>
      </div>
    );
  }

  if (error || !request) {
    return (
      <>
        <Link href="/" className="back-link">
          ← Back to requests
        </Link>
        <div className="state-panel">
          <p>{error ?? "The requested record does not exist."}</p>
        </div>
      </>
    );
  }

  const actions = user ? availableActions(request, user) : [];
  const creator = users.find((candidate) => candidate.id === request.createdBy);

  return (
    <>
      <Link href="/" className="back-link">
        ← Back to requests
      </Link>

      <div className="title-row">
        <h1>{request.title}</h1>
        <StatusBadge status={request.status} />
      </div>
      <p className="muted" style={{ marginBottom: 20 }}>
        {request.id}
      </p>

      <div className="detail-grid">
        <section className="panel">
          <h2>Description</h2>
          <p className="description-text">{request.description}</p>
          <div className="meta" style={{ marginTop: 18 }}>
            <span>Created by {creator?.name ?? request.createdBy}</span>
            <span>Created {new Date(request.createdAt).toLocaleString()}</span>
            <span>Updated {new Date(request.updatedAt).toLocaleString()}</span>
          </div>
        </section>

        <section className="panel">
          <h2>Actions</h2>
          <div className="action-stack">
            {notice ? <div className="alert success">{notice}</div> : null}
            {actionError ? <div className="alert error">{actionError}</div> : null}

            {actions.length > 0 ? (
              actions.map((action) => (
                <button
                  key={action}
                  className={`${ACTION_CLASSES[action]} block`}
                  disabled={busy}
                  onClick={() => void runAction(action)}
                >
                  {ACTION_LABELS[action]}
                </button>
              ))
            ) : (
              <p className="muted">
                {user
                  ? "No actions are available to you for this request in its current state."
                  : "Select a user to act as."}
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
