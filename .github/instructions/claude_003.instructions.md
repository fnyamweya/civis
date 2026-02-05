---
applyTo: '**'
---
# Juris Domain Context

This file provides domain context for Juris as a legal case management and communications platform.

## Core Domain Concepts

### Matter

```typescript
interface Matter {
  id: MatterId;
  tenantId: TenantId;
  name: string;
  status: "open" | "closed" | "archived";
  jurisdiction: string;
  openedAt: string;
  closedAt?: string;
  createdBy: UserId;
}
```

### Communication

```typescript
interface CommunicationRecord {
  id: CommunicationId;
  tenantId: TenantId;
  matterId: MatterId;
  channel: "email" | "sms" | "voice" | "chat";
  threadId: string;
  recordedAt: string;
}
```

### Document

```typescript
interface Document {
  id: DocumentId;
  tenantId: TenantId;
  matterId: MatterId;
  title: string;
  status: "draft" | "final" | "archived";
  createdAt: string;
  createdBy: UserId;
}
```

### Deadline

```typescript
interface Deadline {
  id: DeadlineId;
  tenantId: TenantId;
  matterId: MatterId;
  dueAt: string;
  status: "pending" | "completed" | "missed";
}
```

## Business Rules

1. All tenant data must be scoped by `tenantId`.
2. Every state-changing action must emit an auditable event.
3. All domain objects must be immutable after creation.
4. No election or campaign domain logic is permitted.