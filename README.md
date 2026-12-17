# Request Workflow

A Next.js (App Router) application for creating, submitting, and reviewing
requests through a role- and state-enforced workflow.

## Workflow

```
Draft ──submit──▶ Submitted ──approve──▶ Approved
  │                    │
  │                    ├──reject──▶ Rejected ──cancel──▶ Cancelled
  │                    │
  │                    └──cancel──▶ Cancelled
  └──cancel──▶ Cancelled
```

| From | Action | To | Role | Ownership |
| --- | --- | --- | --- | --- |
| Draft | submit | Submitted | Creator | creator of the request |
| Draft | cancel | Cancelled | Creator | creator of the request |
| Submitted | approve | Approved | Reviewer | — |
| Submitted | reject | Rejected | Reviewer | — |
| Submitted | cancel | Cancelled | Creator | creator of the request |
| Rejected | cancel | Cancelled | Creator | creator of the request |

`Approved` and `Cancelled` are final states. `Rejected` is not `Approved`, so a
creator may cancel a rejected request but never an approved one.

## Setup

Node.js 20+ is required.

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build
npm start          # serve the production build
npm test           # Vitest unit tests
npm run typecheck  # tsc --noEmit
```

No database or external services are needed.

## Using the App

Pick a user from the **Acting as** selector in the header. The browser sends
that user's id in the `x-user-id` header; the server looks up the user's role
from its own table, so the client cannot assert a role.

Seeded users:

| id | name | role |
| --- | --- | --- |
| `creator-1` | Alice | Creator |
| `creator-2` | Carol | Creator |
| `reviewer-1` | Bob | Reviewer |

To try the workflow:

1. Act as **Alice**, open **New request**, fill in the form, and create a Draft.
2. On the request page, click **Submit for review**.
3. Switch to **Bob** and click **Approve** or **Reject**.

The dashboard supports text search, status filtering, and an **Only mine**
filter.

## API

Every response is JSON. Successful responses wrap the payload in `{ "data": ... }`.
Errors use a single shape:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Cannot cancel a request in \"Approved\" status.",
    "details": [{ "path": "status", "message": "This request is in a final state." }]
  }
}
```

### Endpoints

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| GET | `/api/users` | List seeded users | 200 |
| GET | `/api/requests` | List requests | 200 |
| POST | `/api/requests` | Create a draft request | 201 |
| GET | `/api/requests/:id` | Fetch one request | 200 |
| POST | `/api/requests/:id/transition` | Apply a workflow action | 200 |

`GET /api/requests` accepts optional query filters: `status`, `createdBy`, and
`role` (the creator's role).

`POST /api/requests` requires the `x-user-id` header and a JSON body:

```json
{ "title": "Purchase engineering laptops", "description": "Replace aging hardware for the team." }
```

`title` is trimmed and must be 3–120 characters; `description` is trimmed and
must be 10–2000 characters.

`POST /api/requests/:id/transition` requires the `x-user-id` header and a JSON
body:

```json
{ "action": "submit" }
```

`action` must be one of `submit`, `approve`, `reject`, `cancel`.

### Error codes

| Code | HTTP | When |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Malformed JSON, invalid body, or invalid query parameter |
| `UNAUTHENTICATED` | 401 | Missing or unknown `x-user-id` |
| `FORBIDDEN` | 403 | Wrong role for the action, or not the request's creator |
| `NOT_FOUND` | 404 | Unknown request id |
| `INVALID_TRANSITION` | 409 | The action is not allowed from the request's current status |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

### Example

```bash
curl -s -X POST localhost:3000/api/requests \
  -H 'content-type: application/json' \
  -H 'x-user-id: creator-1' \
  -d '{"title":"Purchase engineering laptops","description":"Replace aging hardware for the team."}'

curl -s -X POST localhost:3000/api/requests/REQ-1/transition \
  -H 'content-type: application/json' \
  -H 'x-user-id: creator-1' \
  -d '{"action":"submit"}'

curl -s -X POST localhost:3000/api/requests/REQ-1/transition \
  -H 'content-type: application/json' \
  -H 'x-user-id: reviewer-1' \
  -d '{"action":"approve"}'
```

## Project Structure

```
src/
  domain/
    request.ts        Request entity and statuses
    user.ts           User entity and roles
    errors.ts         AppError codes and HTTP status mapping
    schemas.ts        Zod input and query schemas
    workflow.ts       Transition table and validateTransition()
    __tests__/        Workflow and schema unit tests
  server/
    store.ts          In-memory store (users, requests)
    requestService.ts Create, list, get, and transition operations
    http.ts           Actor resolution and JSON/error responses
    __tests__/        Service unit tests
  app/
    api/              Route handlers
    page.tsx          Request list, search, and filters
    requests/new/     Create form
    requests/[id]/    Request details and available actions
  components/         UserSwitcher and StatusBadge
  lib/                API client and current-user context
```

## Design Decisions

- **Single transition table.** `TRANSITIONS` in `src/domain/workflow.ts` is the
  only place workflow edges are declared. `validateTransition` checks the edge,
  then the role, then ownership, returning a distinct error code for each.
  `availableActions` filters the same table, so the UI's buttons always match
  what the backend permits.
- **Errors are specific.** An invalid status change returns `409`; a role or
  ownership violation returns `403`. This separates "not possible from this
  state" from "not allowed for this user".
- **Identity is server-resolved.** The client sends only a user id. The user's
  role comes from the server's user table in `requireActor`.
- **Thin routes, testable service.** API routes parse the request, resolve the
  actor, call the service, and format the response. Workflow and request logic
  live in `domain/` and `server/` and are unit tested without HTTP.
- **Validation at the boundary.** Zod schemas trim and bound input, and schema
  failures become `400` responses with field-level `details` that the form shows
  next to each field.

## Assumptions

- **Storage is in memory.** Data resets when the server restarts, and separate
  processes have separate state. The store lives on `globalThis` so all API
  routes in one server process share it and dev hot reloads do not clear it.
- **Authentication is simulated.** The user switcher picks a seeded user in
  place of a real session or token. A real deployment would replace
  `requireActor` with session-based authentication.
- **One creator per request.** `createdBy` holds a single user, and ownership
  checks compare it with the acting user.
- **Rejected requests can be cancelled.** "Cancel before approval" is treated as
  "cancel while not approved", so `Rejected → Cancelled` is allowed while
  `Approved` is final.
- **Requests are immutable after creation.** There are no edit or delete
  endpoints; title and description cannot be changed.
- **Reviews are not attributed.** The request stores its status only, matching
  the entity fields in the brief.
