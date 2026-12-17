# Request Workflow

A small full-stack Next.js (App Router) application for creating, submitting, and
reviewing requests through a strictly enforced status workflow.

## Status Workflow

```
Draft ──submit──▶ Submitted ──approve──▶ Approved (final)
  │                    │
  │                    └──reject──▶ Rejected ──cancel──▶ Cancelled (final)
  └──cancel──▶ Cancelled (final)
```

| From      | Action  | To        | Allowed role      | Ownership required |
| --------- | ------- | --------- | ----------------- | ------------------ |
| Draft     | submit  | Submitted | Creator           | Yes                |
| Draft     | cancel  | Cancelled | Creator           | Yes                |
| Submitted | approve | Approved  | Reviewer          | No                 |
| Submitted | reject  | Rejected  | Reviewer          | No                 |
| Submitted | cancel  | Cancelled | Creator           | Yes                |
| Rejected  | cancel  | Cancelled | Creator           | Yes                |
| Approved  | —       | —         | —                 | final state        |
| Cancelled | —       | —         | —                 | final state        |

`Rejected` is not `Approved`, so the requirement "can cancel before approval"
holds: a creator may cancel a `Rejected` request but never an `Approved` one.

## Setup

Requires Node.js 20+ (developed on Node 24).

```bash
npm install
npm run dev      # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

Tests and typecheck:

```bash
npm test         # Vitest: workflow + service unit tests
npm run typecheck
```

No database or external services are required.

## Using the app

A **user switcher** in the header selects the acting user. Identity is sent as the
`x-user-id` request header, and the server resolves the role from its own user
table — the client can never assert a role.

Seeded users:

| id           | name  | role     |
| ------------ | ----- | -------- |
| `creator-1`  | Alice | Creator  |
| `creator-2`  | Carol | Creator  |
| `reviewer-1` | Bob   | Reviewer |

Typical flow: act as **Alice** → create a request (saved as `Draft`) → open it and
**Submit for review** → switch to **Bob** → **Approve** or **Reject**.

## API

All responses are JSON. Errors share one shape:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Cannot cancel a request in \"Approved\" status.",
    "details": [{ "path": "status", "message": "This request is in a final state." }]
  }
}
```

| Method | Path                                | Purpose                       | Success |
| ------ | ----------------------------------- | ----------------------------- | ------- |
| GET    | `/api/users`                        | List seeded users             | 200     |
| GET    | `/api/requests`                     | List requests (filterable)    | 200     |
| POST   | `/api/requests`                     | Create a draft                | 201     |
| GET    | `/api/requests/:id`                 | Fetch one request             | 200     |
| POST   | `/api/requests/:id/transition`      | Apply a workflow action       | 200     |

`GET /api/requests` filters: `status`, `createdBy`, `role` (creator's role).

`POST /api/requests` body: `{ "title": string, "description": string }`
(trimmed, title 3–120 chars, description 10–2000 chars).

`POST /api/requests/:id/transition` body: `{ "action": "submit" | "approve" | "reject" | "cancel" }`

Both POST routes require the `x-user-id` header.

### Error codes

| Code                 | HTTP | Meaning                                    |
| -------------------- | ---- | ------------------------------------------ |
| `VALIDATION_ERROR`   | 400  | Malformed body/query, failed Zod validation |
| `UNAUTHENTICATED`    | 401  | Missing or unknown `x-user-id`              |
| `FORBIDDEN`          | 403  | Wrong role, or not the request's creator    |
| `NOT_FOUND`          | 404  | Unknown request id                          |
| `INVALID_TRANSITION` | 409  | Status/action pair not permitted            |
| `INTERNAL_ERROR`     | 500  | Unexpected failure                          |

### Example

```bash
curl -s -X POST localhost:3000/api/requests \
  -H 'content-type: application/json' -H 'x-user-id: creator-1' \
  -d '{"title":"Buy laptops","description":"Replace aging hardware."}'

curl -s -X POST localhost:3000/api/requests/REQ-1/transition \
  -H 'content-type: application/json' -H 'x-user-id: creator-1' \
  -d '{"action":"submit"}'

curl -s -X POST localhost:3000/api/requests/REQ-1/transition \
  -H 'content-type: application/json' -H 'x-user-id: reviewer-1' \
  -d '{"action":"approve"}'
```

## Structure

```
src/
  domain/                 Pure business rules — no framework or I/O
    request.ts            Request entity, statuses
    user.ts               User entity, roles
    errors.ts             AppError → HTTP status mapping
    schemas.ts            Zod payload/query schemas
    workflow.ts           TRANSITIONS table + validateTransition()
  server/                 Application layer over the in-memory store
    store.ts              Singleton store (users, requests)
    requestService.ts     create/list/get/transition operations
    http.ts               Actor resolution, JSON + error responses
  app/
    api/.../route.ts      Thin HTTP handlers (parse → service → respond)
    page.tsx              Dashboard
    requests/new/         Create form
    requests/[id]/        Detail + action buttons
  lib/                    Client fetch wrapper, current-user context
  components/             Header user switcher, status badge
```

## Design decisions

- **One transition table.** `TRANSITIONS` in `src/domain/workflow.ts` is the only
  place edges are declared. `validateTransition` checks the edge, then the role,
  then ownership, so each failure maps to a distinct error code. Both the API and
  the UI's action buttons read from it, so they cannot drift apart.
- **Separate checks for distinct errors.** A blocked transition returns 409; a
  role or ownership violation returns 403. This keeps "you can't do this at all"
  distinct from "not from this state".
- **Roles are server-owned.** The client sends only a user id. Roles live in the
  server's user table, so a request cannot claim a role.
- **Thin routes, testable service.** Route handlers only parse input, resolve the
  actor, and delegate. All rules live in `domain/` and `server/`, which are unit
  tested without HTTP.
- **Zod at the boundary.** Inputs are trimmed and length-bounded; validation
  failures become 400s with per-field `details` the form displays inline.

## Assumptions

- **In-memory storage.** Data resets on restart, and each server process has its
  own copy (so `next dev` and `next start` do not share state). This is allowed by
  the brief and keeps setup to `npm install`.
- **No authentication.** The user switcher simulates login by picking a seeded
  user. A real deployment would derive the user from a session/JWT instead; the
  `requireActor` boundary is the single place to change.
- **One creator per request.** `createdBy` is a single user; ownership checks
  compare it to the acting user.
- **Creators can cancel rejected requests.** "Before approval" is read as "not
  yet approved", so `Rejected → Cancelled` is permitted while `Approved` is final.
- **No edit/delete endpoints.** The brief covers creation and transitions only;
  draft content is immutable once created.
- **Reviews are not attributed.** The request stores status, not who approved it,
  since the entity spec has no such field.
