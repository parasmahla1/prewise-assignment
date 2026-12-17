"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
      <section className="panel">
        <h1>Not allowed</h1>
        <p className="subtle">Only users with the Creator role can create requests.</p>
        <p style={{ marginTop: 16 }}>
          <Link href="/">Back to requests</Link>
        </p>
      </section>
    );
  }

  return (
    <>
      <div className="spread" style={{ marginBottom: 20 }}>
        <div>
          <h1>New request</h1>
          <p className="subtle">Saved as a Draft. You can submit it for review afterwards.</p>
        </div>
        <Link href="/">Back</Link>
      </div>

      <section className="panel">
        <form className="stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="alert error">{formError}</div> : null}

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Purchase new laptops"
              maxLength={200}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title ? (
              <span className="alert error" style={{ padding: "6px 10px" }}>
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
              placeholder="Explain what you need and why."
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description ? (
              <span className="alert error" style={{ padding: "6px 10px" }}>
                {fieldErrors.description}
              </span>
            ) : null}
          </div>

          <div className="actions">
            <button type="submit" className="primary" disabled={submitting || !user}>
              {submitting ? "Creating…" : "Create draft"}
            </button>
            <Link href="/" className="button-link">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
