# OrbitDesk REST API v1

All endpoints are workspace scoped. Create a workspace API key in **Settings → API keys**. The full key is displayed once at creation; store it in a secret manager. Send it with `Authorization: Bearer <key>`.

## List issues

`GET /api/v1/workspaces/{workspaceSlug}/issues`

Query parameters: `q` (text search), `status` (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), `sort` (`updated`, `created`, `priority`, `title`; default `updated`), `order` (`asc` or `desc`; default `desc`), `page` (default 1), and `pageSize` (default 20, maximum 100).

```http
GET /api/v1/workspaces/acme/issues?status=IN_PROGRESS&page=1
Authorization: Bearer od_your_secret_key
```

Response `200`:

```json
{
  "data": [{ "id": "...", "key": "ACME-001", "title": "...", "status": "IN_PROGRESS" }],
  "pagination": { "total": 1, "page": 1, "pageSize": 20, "pages": 1 }
}
```

## Create an issue

`POST /api/v1/workspaces/{workspaceSlug}/issues`

```json
{
  "title": "Review the new onboarding flow",
  "description": "Check the first-run experience on mobile.",
  "status": "TODO",
  "priority": "HIGH",
  "dueDate": "2026-12-31"
}
```

Response `201` contains the created issue under `data`.

## Status codes

- `401`: missing, unknown, or revoked API key
- `403`: the API key belongs to a different workspace
- `422`: invalid query or JSON body, with Zod issue details
- `429`: request limit reached; retry after the `Retry-After` interval
- `201`: issue created
- `200`: issues listed

## Signed webhook

`POST /api/webhooks/refresh` updates an issue status. Include `x-orbit-timestamp` (Unix seconds), a unique random `x-orbit-nonce` (at least 16 URL-safe characters), and `x-orbit-signature`. Sign the exact raw JSON body with HMAC SHA-256 using `WEBHOOK_SECRET` over `${timestamp}.${nonce}.${rawBody}` and send the lowercase hex digest. Requests more than five minutes from the server clock, invalid signatures, and replayed nonces are rejected. Nonces are stored in Upstash Redis for five minutes; configure Redis before enabling webhooks in production.

```json
{ "workspaceSlug": "acme", "issueId": "cl...", "status": "DONE" }
```
