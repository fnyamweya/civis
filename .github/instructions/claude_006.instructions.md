---
applyTo: '**'
---
# Testing Patterns

Standards for testing in the Juris platform. Legal workflows require high coverage and deterministic behavior.

## Test Organization

```
modules/{name}/src/
├── domain/
│   ├── {name}.aggregate.ts
│   └── __tests__/
│       └── {name}.aggregate.test.ts    # Unit tests
├── application/
│   ├── create-{name}.ts
│   └── __tests__/
│       └── create-{name}.test.ts       # Unit tests
├── infrastructure/
│   └── __tests__/
│       └── {name}.repository.test.ts   # Integration tests
└── api/
    └── __tests__/
        └── {name}.routes.test.ts       # API tests
```

## Unit Tests (Domain Layer)

```typescript
// modules/domain-matters/src/domain/__tests__/matter.aggregate.test.ts

import { describe, it, expect } from "vitest";
import { FixedClock } from "@juris/kernel/time";
import { MatterAggregate } from "../matter.aggregate.js";

describe("MatterAggregate", () => {
  const clock = FixedClock.at("2026-02-04T10:00:00Z");

  it("creates an open matter", () => {
    const result = MatterAggregate.create(
      {
        tenantId: "tenant-123" as TenantId,
        name: "Acme v. Contoso",
        jurisdiction: "CA",
        createdBy: "user-456" as UserId,
      },
      clock
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.type).toBe("MATTER_CREATED");
      expect(result.value.status).toBe("open");
    }
  });
});
```

## Testing Use Cases

```typescript
// modules/domain-communications/src/application/__tests__/record-communication.test.ts

import { describe, it, expect, beforeEach, vi } from "vitest";
import { FixedClock } from "@juris/kernel/time";
import { Ok } from "@juris/kernel/types";
import { recordCommunication } from "../record-communication.js";
import type { RecordCommunicationDependencies } from "../record-communication.js";

describe("recordCommunication use case", () => {
  const clock = FixedClock.at("2026-02-04T10:00:00Z");

  let mockDeps: RecordCommunicationDependencies;

  beforeEach(() => {
    mockDeps = {
      clock,
      eventStore: {
        append: vi.fn().mockResolvedValue(undefined),
        loadStream: vi.fn(),
      },
      matterRepository: {
        findById: vi.fn(),
      },
    };
  });

  it("records a communication for an open matter", async () => {
    mockDeps.matterRepository.findById = vi.fn().mockResolvedValue(
      Ok({ id: "matter-123", status: "open" })
    );

    const result = await recordCommunication(
      {
        tenantId: "tenant-123" as any,
        matterId: "matter-123" as any,
        channel: "email",
        threadId: "thread-456",
      },
      mockDeps
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.type).toBe("COMMUNICATION_RECORDED");
      expect(mockDeps.eventStore.append).toHaveBeenCalled();
    }
  });
});
```

## Integration Tests

```typescript
// modules/domain-documents/src/infrastructure/__tests__/document.repository.test.ts

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createTestDatabase, TestDatabase } from "@juris/testing";
import { createDocumentRepository } from "../document.repository.js";
import type { TenantId, DocumentId } from "@juris/kernel/types";

describe("DocumentRepository", () => {
  let db: TestDatabase;
  let repo: ReturnType<typeof createDocumentRepository>;
  const tenantId = "tenant-integration-test" as TenantId;

  beforeAll(async () => {
    db = await createTestDatabase();
    repo = createDocumentRepository(db.client);
  });

  afterAll(async () => {
    await db.cleanup();
  });

  beforeEach(async () => {
    await db.truncate("documents");
  });

  it("saves and retrieves a document", async () => {
    const document = {
      id: "doc-test-1" as DocumentId,
      tenantId,
      matterId: "matter-1" as any,
      title: "Test Document",
      status: "draft",
      createdAt: "2026-02-04T10:00:00Z",
      createdBy: "user-1" as any,
      version: 1,
    };

    await repo.save(document);

    const result = await repo.findById(tenantId, document.id);
    expect(result.ok).toBe(true);
  });
});
```

## API Tests

```typescript
// modules/domain-matters/src/api/__tests__/matter.routes.test.ts

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createTestApp, TestApp } from "@juris/testing";

describe("Matter API", () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.cleanup();
  });

  beforeEach(async () => {
    await app.resetData();
  });

  it("creates a matter", async () => {
    const response = await app.request("/api/v1/matters", {
      method: "POST",
      headers: app.authHeaders(),
      json: {
        name: "Acme v. Contoso",
        jurisdiction: "CA",
        openedAt: "2026-02-04T10:00:00Z",
      },
    });

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.id).toBeDefined();
  });
});
```

## Test Utilities

```typescript
// packages/testing/src/fixtures/factories.ts

import { faker } from "@faker-js/faker";
import type { TenantId, MatterId, UserId } from "@juris/kernel/types";

export function createMatterFixture(overrides: Partial<Matter> = {}): Matter {
  return {
    id: faker.string.uuid() as MatterId,
    tenantId: faker.string.uuid() as TenantId,
    name: "Sample Matter",
    status: "open",
    jurisdiction: "CA",
    openedAt: faker.date.past().toISOString(),
    createdBy: faker.string.uuid() as UserId,
    ...overrides,
  };
}
```

## Coverage Requirements

Minimum coverage targets:

| Layer | Line Coverage | Branch Coverage |
|-------|---------------|-----------------|
| Domain | 95% | 90% |
| Application | 90% | 85% |
| Infrastructure | 80% | 75% |
| API | 85% | 80% |

Integrity-critical modules (audit, secure messaging) require 100% branch coverage for core logic.