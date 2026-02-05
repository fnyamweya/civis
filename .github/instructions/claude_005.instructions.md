---
applyTo: '**'
---
# API Design Patterns

Standards for HTTP API design in the Juris platform.

## Route Structure

```
/api/v1/{resource}              # Collection
/api/v1/{resource}/{id}         # Individual resource
/api/v1/{resource}/{id}/{sub}   # Sub-resource

# Examples:
POST   /api/v1/matters                    # Create matter
GET    /api/v1/matters                    # List matters
GET    /api/v1/matters/{id}               # Get matter
PATCH  /api/v1/matters/{id}               # Update matter
DELETE /api/v1/matters/{id}               # Delete matter
GET    /api/v1/matters/{id}/documents     # List documents in matter
POST   /api/v1/matters/{id}/documents     # Add document to matter
POST   /api/v1/matters/{id}/actions/close # Action endpoint
```

## Request/Response Patterns

### Successful Responses

```typescript
// 200 OK - Resource retrieved or updated
{
  "id": "mat_abc123",
  "name": "Acme v. Contoso",
  "status": "draft",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}

// 201 Created - Resource created
{
  "id": "mat_abc123",
  "name": "Acme v. Contoso",
  "status": "draft",
  "createdAt": "2024-01-15T10:30:00Z"
}
// Location header: /api/v1/matters/mat_abc123
// 204 No Content - Action completed, no body

// 202 Accepted - Async operation started
{
  "jobId": "job_xyz789",
  "status": "pending",
  "statusUrl": "/api/v1/jobs/job_xyz789"
}
```

### Error Responses

```typescript
// Standard error format
interface ErrorResponse {
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable message
    requestId: string;      // For support lookup
    details?: unknown;      // Additional context (validation errors, etc.)
  };
}

// 400 Bad Request - Validation error
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "requestId": "req_abc123",
    "details": {
      "violations": [
        { "field": "name", "message": "Name is required", "code": "required" },
        { "field": "scheduledEnd", "message": "Must be after start date", "code": "invalid" }
      ]
    }
  }
}

// 401 Unauthorized
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "requestId": "req_abc123"
  }
}

// 403 Forbidden
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Permission 'matter:close' required",
    "requestId": "req_abc123"
  }
}

// 404 Not Found
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Matter 'mat_abc123' not found",
    "requestId": "req_abc123"
  }
}

// 409 Conflict
{
  "error": {
    "code": "CONFLICT",
    "message": "Matter is already closed",
    "requestId": "req_abc123",
    "details": {
      "currentStatus": "open",
      "attemptedAction": "open"
    }
  }
}

// 429 Rate Limited
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests",
    "requestId": "req_abc123",
    "details": {
      "retryAfter": 60
    }
  }
}
// Retry-After header: 60

// 500 Internal Error
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred",
    "requestId": "req_abc123"
  }
}
```

## Pagination

Use cursor-based pagination for all list endpoints.

```typescript
// Request
GET /api/v1/matters?limit=20&cursor=eyJpZCI6Im1hdF9hYmMxMjMifQ

// Response
{
  "data": [
    { "id": "mat_def456", "name": "Matter 1", ... },
    { "id": "mat_ghi789", "name": "Matter 2", ... },
    // ... up to 20 items
  ],
  "pagination": {
    "hasMore": true,
    "nextCursor": "eyJpZCI6ImVsZWNfZ2hpNzg5In0",
    "totalCount": 150  // Optional, expensive to compute
  }
}

// Implementation
const PaginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    hasMore: boolean;
    nextCursor?: string;
    totalCount?: number;
  };
}

function encodeCursor(data: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(data)).toString("base64url");
}

function decodeCursor(cursor: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(cursor, "base64url").toString());
}
```

## Filtering & Sorting

```typescript
// Request
GET /api/v1/matters?status=open&jurisdiction=CA&sort=-createdAt

// Query parameters
const FilterSchema = z.object({
  status: z.enum(["open", "closed", "archived"]).optional(),
  jurisdiction: z.string().min(1).max(200).optional(),
  sort: z.string().regex(/^-?(createdAt|updatedAt|name)$/).default("-createdAt"),
});

// Implementation
function parseSort(sort: string): { field: string; direction: "asc" | "desc" } {
  if (sort.startsWith("-")) {
    return { field: sort.slice(1), direction: "desc" };
  }
  return { field: sort, direction: "asc" };
}
```

## Idempotency

All non-GET endpoints should support idempotency.

```typescript
// Request with idempotency key
POST /api/v1/matters
Idempotency-Key: idem_user123_create_matter_2024-01-15

// Implementation
app.post("/matters", async (c) => {
  const idempotencyKey = c.req.header("Idempotency-Key");
  
  if (idempotencyKey) {
    // Check for existing response
    const cached = await idempotencyStore.get(idempotencyKey);
    if (cached) {
      c.header("X-Idempotency-Replayed", "true");
      return c.json(cached.body, cached.status);
    }
  }
  
  // Process request
  const result = await createMatter(command);
  
  // Cache response
  if (idempotencyKey) {
    await idempotencyStore.set(idempotencyKey, {
      status: 201,
      body: result,
    }, { ttl: 24 * 60 * 60 }); // 24 hours
  }
  
  return c.json(result, 201);
});
```

## Route Implementation Template

```typescript
// modules/{name}/src/api/{name}.routes.ts

import { Hono } from "hono";
import { z } from "zod";
import { validateOrThrow } from "@juris/kernel/validation";
import {
  TenantIdSchema,
  MatterIdSchema,
} from "@juris/kernel/types";
import type { AppEnv } from "@juris/api/types";

// Schemas
const Create{Name}RequestSchema = z.object({
  name: z.string().min(1).max(500),
  // ... other fields
});

const Update{Name}RequestSchema = z.object({
  name: z.string().min(1).max(500).optional(),
  // ... other optional fields
}).refine(
  data => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

const {Name}ParamsSchema = z.object({
  id: z.string().uuid(),
});

const {Name}QuerySchema = z.object({
  status: z.enum(["active", "archived"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

// Routes
export const {name}Routes = new Hono<AppEnv>();

// List
{name}Routes.get("/", async (c) => {
  const tenantId = c.get("tenantId");
  const query = validateOrThrow({Name}QuerySchema, c.req.query());
  const logger = c.get("logger");
  
  logger.debug({ query }, "Listing {name}s");
  
  const result = await c.get("deps").{name}Queries.list(tenantId, query);
  
  return c.json({
    data: result.items,
    pagination: {
      hasMore: result.hasMore,
      nextCursor: result.nextCursor,
    },
  });
});

// Get by ID
{name}Routes.get("/:id", async (c) => {
  const tenantId = c.get("tenantId");
  const params = validateOrThrow({Name}ParamsSchema, c.req.param());
  
  const result = await c.get("deps").{name}Queries.getById(
    tenantId,
    params.id as {Name}Id
  );
  
  if (!result.ok) {
    if (result.error.type === "{NAME}_NOT_FOUND") {
      return c.json({ error: result.error }, 404);
    }
    return c.json({ error: result.error }, 400);
  }
  
  return c.json(result.value);
});

// Create
{name}Routes.post("/", async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const correlationId = c.get("correlationId");
  const body = validateOrThrow(Create{Name}RequestSchema, await c.req.json());
  
  // Check idempotency
  const idempotencyKey = c.req.header("Idempotency-Key");
  if (idempotencyKey) {
    const cached = await c.get("deps").idempotencyStore.get(idempotencyKey);
    if (cached) {
      c.header("X-Idempotency-Replayed", "true");
      return c.json(cached.body, cached.status as 201);
    }
  }
  
  const result = await c.get("deps").create{Name}({
    tenantId,
    createdBy: userId,
    correlationId,
    ...body,
  });
  
  if (!result.ok) {
    return c.json({ error: result.error }, 400);
  }
  
  const response = { id: result.value.{name}Id };
  
  // Cache for idempotency
  if (idempotencyKey) {
    await c.get("deps").idempotencyStore.set(
      idempotencyKey,
      { status: 201, body: response },
      { ttl: 86400 }
    );
  }
  
  c.header("Location", `/api/v1/{name}s/${result.value.{name}Id}`);
  return c.json(response, 201);
});

// Update
{name}Routes.patch("/:id", async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const params = validateOrThrow({Name}ParamsSchema, c.req.param());
  const body = validateOrThrow(Update{Name}RequestSchema, await c.req.json());
  
  const result = await c.get("deps").update{Name}({
    tenantId,
    {name}Id: params.id as {Name}Id,
    updatedBy: userId,
    ...body,
  });
  
  if (!result.ok) {
    if (result.error.type === "{NAME}_NOT_FOUND") {
      return c.json({ error: result.error }, 404);
    }
    return c.json({ error: result.error }, 400);
  }
  
  return c.json(result.value);
});

// Delete
{name}Routes.delete("/:id", async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const params = validateOrThrow({Name}ParamsSchema, c.req.param());
  
  const result = await c.get("deps").delete{Name}({
    tenantId,
    {name}Id: params.id as {Name}Id,
    deletedBy: userId,
  });
  
  if (!result.ok) {
    if (result.error.type === "{NAME}_NOT_FOUND") {
      return c.json({ error: result.error }, 404);
    }
    return c.json({ error: result.error }, 400);
  }
  
  return c.body(null, 204);
});

// Action endpoint example
{name}Routes.post("/:id/actions/archive", async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const params = validateOrThrow({Name}ParamsSchema, c.req.param());
  const body = validateOrThrow(
    z.object({ reason: z.string().min(1).max(1000) }),
    await c.req.json()
  );
  
  const result = await c.get("deps").archive{Name}({
    tenantId,
    {name}Id: params.id as {Name}Id,
    archivedBy: userId,
    reason: body.reason,
  });
  
  if (!result.ok) {
    if (result.error.type === "{NAME}_NOT_FOUND") {
      return c.json({ error: result.error }, 404);
    }
    if (result.error.type === "INVALID_{NAME}_STATE") {
      return c.json({ error: result.error }, 409);
    }
    return c.json({ error: result.error }, 400);
  }
  
  return c.json({ status: "archived" });
});
```

## Standard Headers

### Request Headers

```typescript
// Required
Authorization: Bearer <token>
Content-Type: application/json

// Optional
Idempotency-Key: <unique-key>
X-Request-ID: <client-generated-id>
Accept-Language: en-US
```

### Response Headers

```typescript
// Always present
X-Request-ID: <request-id>
X-Correlation-ID: <correlation-id>

// On create
Location: /api/v1/resource/{id}

// On rate limit
Retry-After: <seconds>
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 42
X-RateLimit-Reset: 1609459200

// On idempotent replay
X-Idempotency-Replayed: true
```

## Webhook Payloads

```typescript
// Webhook event structure
interface WebhookEvent {
  id: string;              // Unique event ID
  type: string;            // Event type (e.g., "matter.opened")
  createdAt: string;       // ISO 8601 timestamp
  tenantId: TenantId;
  data: unknown;           // Event-specific payload
}

// Example events
{
  "id": "evt_abc123",
  "type": "matter.opened",
  "createdAt": "2024-01-15T10:30:00Z",
  "tenantId": "ten_xyz789",
  "data": {
    "matterId": "mat_def456",
    "name": "Acme v. Contoso",
    "openedAt": "2024-01-15T10:30:00Z",
    "openedBy": "user_123"
  }
}

// Webhook delivery
POST https://customer.example.com/webhooks/juris
Content-Type: application/json
X-Webhook-ID: evt_abc123
X-Webhook-Timestamp: 1705315800
X-Webhook-Signature: sha256=...

// Signature verification
const payload = JSON.stringify(body);
const timestamp = headers["x-webhook-timestamp"];
const signature = headers["x-webhook-signature"].replace("sha256=", "");

const expected = createHmac("sha256", webhookSecret)
  .update(`${timestamp}.${payload}`)
  .digest("hex");

const isValid = timingSafeEqual(
  Buffer.from(signature, "hex"),
  Buffer.from(expected, "hex")
);
```