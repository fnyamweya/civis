---
applyTo: '**'
---
# Security Patterns

This file documents security patterns that MUST be followed in all code.

## Authentication & Authorization

### Always Check Tenant Context

```typescript
// ✅ CORRECT - Tenant scoping on every query
async function getMatter(tenantId: TenantId, matterId: MatterId) {
  return db.query.matters.findFirst({
    where: and(
      eq(matters.tenantId, tenantId),  // Always include tenant
      eq(matters.id, matterId)
    ),
  });
}

// ❌ WRONG - Missing tenant scope (data leak!)
async function getMatter(matterId: MatterId) {
  return db.query.matters.findFirst({
    where: eq(matters.id, matterId),  // Can access other tenants' data
  });
}
```

### Permission Checks

```typescript
// ✅ CORRECT - Check permission before action
async function closeMatter(
  command: CloseMatterCommand,
  actor: Actor,
  deps: Dependencies
): Promise<Result<MatterClosedEvent, AuthorizationError | MatterError>> {
  // Check permission first
  const authorized = await deps.authorizer.check(
    actor,
    "matter:close",
    { tenantId: command.tenantId, matterId: command.matterId }
  );
  
  if (!authorized) {
    return Err(forbidden("matter:close"));
  }
  
  // Proceed with business logic
  // ...
}

// ❌ WRONG - No permission check
  // Directly performs action without authorization
```

### Role Separation

```typescript
// ✅ CORRECT - Four-eyes principle enforcement
async function approveVerification(
  command: ApproveVerificationCommand,
  actor: Actor
): Promise<Result<VerificationApprovedEvent, VerificationError>> {
  const verification = await repo.findById(command.verificationId);
  
  // Check that approver is not the submitter
  if (verification.submittedBy === actor.userId) {
    return Err({
      type: "ROLE_SEPARATION_VIOLATION",
      message: "Cannot approve own submission",
      submittedBy: verification.submittedBy,
      approver: actor.userId,
    });
  }
  
  // Check that approver doesn't have conflict of interest
  if (await hasConflictOfInterest(actor, verification.matterId)) {
    return Err({
      type: "CONFLICT_OF_INTEREST",
      message: "Approver has conflict of interest",
    });
  }
  
  // Proceed
}
```

## Data Protection

### Never Log PII

```typescript
// ✅ CORRECT - Log event without PII
logger.info({
  eventType: "CLIENT_CONTACT_RECORDED",
  matterId: event.matterId,
  channel: event.channel,
  // No client name, address, etc.
}, "Client communication recorded");

// ❌ WRONG - Logging PII
logger.info({
  clientName: event.clientName,      // PII!
  clientAddress: event.address,     // PII!
  clientEmail: event.email,         // PII!
}, "Client communication recorded");
```

### Hash Identifying Information

```typescript
import { createHash } from "crypto";

// ✅ CORRECT - Hash IP address before storing
function hashIpAddress(ip: string): string {
  return createHash("sha256")
    .update(ip)
    .update(process.env.IP_HASH_SALT!)  // Use salt to prevent rainbow tables
    .digest("hex");
}

interface AccessLogEntry {
  accessId: AccessId;
  matterId: MatterId;
  actorId: UserId;
  ipHash: string;  // Hashed, not raw IP
  deviceFingerprintHash: string;  // Hashed
}

// ❌ WRONG - Storing raw IP
interface AccessLogEntry {
  ipAddress: string;  // Raw IP - privacy violation
}
```

### Encrypt Sensitive Data

```typescript
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

// ✅ CORRECT - Encrypt document payloads at rest
function encryptDocumentPayload(
  payload: DocumentPayload,
  encryptionKey: Buffer
): EncryptedData {
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}
```

## Input Validation

### Always Validate External Input

```typescript
// ✅ CORRECT - Validate everything from outside
const CreateMatterSchema = z.object({
  tenantId: TenantIdSchema,
  name: z.string()
    .min(1, "Name is required")
    .max(500, "Name too long")
    .refine(val => !/<script/i.test(val), "Invalid characters"),
  jurisdiction: z.string().min(1).max(200),
  openedAt: z.string().datetime(),
});

app.post("/matters", async (c) => {
  const body = validateOrThrow(CreateMatterSchema, await c.req.json());
  // body is now safe to use
});

// ❌ WRONG - Trusting input
app.post("/matters", async (c) => {
  const body = await c.req.json();  // Unvalidated!
  await createMatter(body);  // SQL injection, type confusion, etc.
});
```

### Validate File Uploads

```typescript
// ✅ CORRECT - Strict file validation
const AllowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

const MaxFileSize = 10 * 1024 * 1024; // 10MB

async function validateFileUpload(file: File): Result<ValidatedFile, FileError> {
  // Check size
  if (file.size > MaxFileSize) {
    return Err({ type: "FILE_TOO_LARGE", maxSize: MaxFileSize, actualSize: file.size });
  }
  
  // Check MIME type
  if (!AllowedMimeTypes.has(file.type)) {
    return Err({ type: "INVALID_FILE_TYPE", allowed: [...AllowedMimeTypes] });
  }
  
  // Verify magic bytes match MIME type
  const buffer = await file.arrayBuffer();
  const actualType = detectMimeType(new Uint8Array(buffer));
  if (actualType !== file.type) {
    return Err({ type: "MIME_TYPE_MISMATCH", claimed: file.type, actual: actualType });
  }
  
  // Sanitize filename
  const safeName = sanitizeFilename(file.name);
  
  return Ok({ file, safeName, mimeType: actualType });
}
```

### SQL Injection Prevention

```typescript
// ✅ CORRECT - Parameterized queries (Drizzle handles this)
const results = await db
  .select()
  .from(matters)
  .where(and(
    eq(matters.tenantId, tenantId),
    eq(matters.status, status)
  ));

// ❌ WRONG - String interpolation (SQL injection!)
const results = await db.execute(
  `SELECT * FROM matters WHERE tenant_id = '${tenantId}'`  // NEVER DO THIS
);
```

## Rate Limiting

### Apply Rate Limits to All Public Endpoints

```typescript
// ✅ CORRECT - Rate limiting
import { Ratelimit } from "@upstash/ratelimit";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 m"),  // 100 requests per minute
});

app.use("*", async (c, next) => {
  const ip = c.req.header("x-forwarded-for") ?? "unknown";
  const { success, remaining, reset } = await ratelimit.limit(ip);
  
  c.header("X-RateLimit-Remaining", String(remaining));
  c.header("X-RateLimit-Reset", String(reset));
  
  if (!success) {
    return c.json({ error: "Rate limit exceeded" }, 429);
  }
  
  await next();
});
```

### Stricter Limits for Sensitive Operations

```typescript
// ✅ CORRECT - Stricter limits for sensitive document exports
const exportRatelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "1 m"),  // 10 exports per minute max
  prefix: "document-export",
});

app.post("/documents/export", async (c) => {
  const actorId = c.get("userId");
  const { success } = await exportRatelimit.limit(actorId);
  
  if (!success) {
    // Log potential abuse
    logger.warn({ actorId }, "Document export rate limit exceeded");
    return c.json({ error: "Too many requests" }, 429);
  }
  
  // Proceed with export
});
```

## Secrets Management

### Never Hardcode Secrets

```typescript
// ✅ CORRECT - Load from environment
const config = {
  jwtSecret: process.env.JWT_SECRET,
  encryptionKey: Buffer.from(process.env.ENCRYPTION_KEY!, "hex"),
  databaseUrl: process.env.DATABASE_URL,
};

// Validate secrets are present
if (!config.jwtSecret || config.jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters");
}

// ❌ WRONG - Hardcoded secrets
const JWT_SECRET = "my-super-secret-key";  // NEVER DO THIS
```

### Rotate Secrets Gracefully

```typescript
// ✅ CORRECT - Support multiple keys during rotation
const JWT_SECRETS = [
  process.env.JWT_SECRET_CURRENT!,
  process.env.JWT_SECRET_PREVIOUS,  // May be undefined
].filter(Boolean);

function verifyToken(token: string): Result<TokenPayload, AuthError> {
  for (const secret of JWT_SECRETS) {
    try {
      const payload = jwt.verify(token, secret);
      return Ok(payload as TokenPayload);
    } catch {
      continue;  // Try next key
    }
  }
  return Err({ type: "INVALID_TOKEN" });
}
```

## Audit Trail

### Log All Security-Relevant Actions

```typescript
// ✅ CORRECT - Comprehensive audit logging
interface AuditEntry {
  id: AuditEntryId;
  tenantId: TenantId;
  correlationId: CorrelationId;
  actorType: "user" | "system" | "api_key";
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: "success" | "failure" | "denied";
  outcomeReason?: string;
  ipHash?: string;
  userAgent?: string;
  occurredAt: string;
}

// Log authentication
await audit.log({
  action: "user:authenticate",
  resourceType: "session",
  outcome: success ? "success" : "failure",
  outcomeReason: success ? undefined : "invalid_credentials",
});

// Log authorization denial
await audit.log({
  action: "matter:close",
  resourceType: "matter",
  resourceId: matterId,
  outcome: "denied",
  outcomeReason: "insufficient_permissions",
});

// Log data access
await audit.log({
  action: "document:export",
  resourceType: "document",
  resourceId: documentId,
  outcome: "success",
  metadata: { documentCount: 1523 },
});
```

## Cryptographic Safety

### Use Established Libraries

```typescript
// ✅ CORRECT - Use well-tested crypto libraries
import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

// ❌ WRONG - Roll your own crypto
function myHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i);
  }
  return hash.toString();  // NEVER DO THIS
}
```

### Timing-Safe Comparison

```typescript
// ✅ CORRECT - Timing-safe comparison for secrets
function verifySignature(expected: string, actual: string): boolean {
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(actual, "hex");
  
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  
  return timingSafeEqual(expectedBuf, actualBuf);
}

// ❌ WRONG - Timing attack vulnerable
function verifySignature(expected: string, actual: string): boolean {
  return expected === actual;  // Timing attack!
}
```

### Secure Random Generation

```typescript
// ✅ CORRECT - Cryptographically secure random
function generateToken(): string {
  return randomBytes(32).toString("hex");
}

function generateReceiptCode(): string {
  return randomBytes(8).toString("hex").toUpperCase();
}

// ❌ WRONG - Math.random is not cryptographically secure
function generateToken(): string {
  return Math.random().toString(36).slice(2);  // PREDICTABLE!
}
```

## Error Handling

### Don't Leak Information in Errors

```typescript
// ✅ CORRECT - Generic error messages in production
function handleDatabaseError(error: unknown): HttpError {
  // Log full error internally
  logger.error({ error }, "Database error");
  
  // Return generic message to client
  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
        requestId: requestId,  // For support lookup
      },
    },
  };
}

// ❌ WRONG - Leaking database details
function handleDatabaseError(error: DatabaseError): HttpError {
  return {
    status: 500,
    body: {
      error: error.message,  // "Connection to postgres:5432 failed"
      query: error.query,    // Exposes schema!
      stack: error.stack,    // Exposes internals!
    },
  };
}
```