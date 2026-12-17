"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DESCRIPTION_MAX, TITLE_MAX } from "@/domain/schemas";
import { ApiError, createRequest } from "@/lib/api";
import { useCurrentUser } from "@/lib/currentUser";

interface FieldErrors {
  title?: string;
  description?: string;
}

export default function NewRequestPage() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      const created = await createRequest({ title, description }, user.id);
      router.push(`/requests/${created.id}`);
    } catch (caught) {
      if (caught instanceof ApiError) {
        const errors: FieldErrors = {};
        for (const detail of caught.details ?? []) {
          if (detail.path === "title" || detail.path === "description") {
            errors[detail.path] = detail.message;
          }
        }
        setFieldErrors(errors);
        setFormError(Object.keys(errors).length > 0 ? null : caught.message);
      } else {
        setFormError("Could not create the request. Please try again.");
      }
      setSubmitting(false);
    }
  }

  if (!loading && user?.role !== "Creator") {
    return (
      <>
        <Link href="/" className="back-link">
          ← Back to requests
        </Link>
        <div className="state-panel">
          <p>Only users with the Creator role can create requests.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Link href="/" className="back-link">
        ← Back to requests
      </Link>
      <div className="page-header">
        <div>
          <h1>New request</h1>
          <p className="muted">New requests start as Draft and can be submitted for review.</p>
        </div>
      </div>

      <section className="panel form-panel">
        <form className="stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="alert error">{formError}</div> : null}

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Purchase engineering laptops"
              maxLength={TITLE_MAX}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "title-error" : "title-hint"}
            />
            <div className="field-foot">
              <span id="title-hint" className="hint">
                Between 3 and {TITLE_MAX} characters.
              </span>
              <span className="counter">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            {fieldErrors.title ? (
              <span id="title-error" className="field-error" role="alert">
                {fieldErrors.title}
              </span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Replace aging laptops for the engineering team."
              maxLength={DESCRIPTION_MAX}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? "description-error" : "description-hint"}
            />
            <div className="field-foot">
              <span id="description-hint" className="hint">
                Between 10 and {DESCRIPTION_MAX} characters.
              </span>
              <span className="counter">
                {description.length}/{DESCRIPTION_MAX}
              </span>
            </div>
            {fieldErrors.description ? (
              <span id="description-error" className="field-error" role="alert">
                {fieldErrors.description}
              </span>
            ) : null}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={submitting || !user}>
              {submitting ? "Creating…" : "Create draft"}
            </button>
            <Link href="/" className="btn">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
