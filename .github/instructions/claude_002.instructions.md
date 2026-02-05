# Code Generation Patterns

When generating code for this project, follow these patterns strictly.

## Creating a New Module

When asked to create a new module, generate this structure:

```
modules/{name}/
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── index.ts
    ├── domain/
    │   ├── index.ts
    │   ├── {name}.aggregate.ts
    │   ├── {name}.events.ts
    │   ├── {name}.errors.ts
    │   └── {name}.types.ts
    ├── application/
    │   ├── index.ts
    │   └── {use-cases}.ts
    ├── infrastructure/
    │   ├── index.ts
    │   └── {name}.repository.ts
    └── api/
        ├── index.ts
        └── {name}.routes.ts
```

### package.json Template

```json
{
  "name": "@civis/{name}",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./domain": {
      "types": "./dist/domain/index.d.ts",
      "import": "./dist/domain/index.js"
    },
    "./api": {
      "types": "./dist/api/index.d.ts",
      "import": "./dist/api/index.js"
    }
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit",
    "clean": "rm -rf dist"
  },
  "dependencies": {
    "@civis/kernel": "workspace:*",
    "@civis/contracts": "workspace:*",
    "@civis/event-sourcing": "workspace:*"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@civis/testing": "workspace:*",
    "typescript": "^5.7.0",
    "vitest": "^2.1.0"
  }
}
```

## Creating an Aggregate

```typescript
// modules/{name}/src/domain/{name}.aggregate.ts

import { deepFreeze } from "@civis/kernel/immutable";
import { type Result, Ok, Err } from "@civis/kernel/types";
import type { Clock } from "@civis/kernel/time";
import type { {Name}State } from "./{name}.types.js";
import type { {Name}Event } from "./{name}.events.js";
import type { {Name}Error } from "./{name}.errors.js";

export class {Name}Aggregate {
  private constructor(
    private readonly state: Readonly<{Name}State>,
    private readonly clock: Clock
  ) {
    Object.freeze(this);
  }

  // Static factory for creating new aggregates
  static create(
    command: Create{Name}Command,
    clock: Clock
  ): Result<{Name}CreatedEvent, {Name}Error> {
    // Validate business rules
    if (!command.name.trim()) {
      return Err({ type: "{NAME}_NAME_REQUIRED" });
    }

    return Ok(deepFreeze({
      type: "{NAME}_CREATED",
      {name}Id: generate{Name}Id(),
      name: command.name,
      createdAt: clock.timestamp(),
    }));
  }

  // Static factory for reconstituting from events
  static reconstitute(events: readonly {Name}Event[], clock: Clock): {Name}Aggregate {
    const state = events.reduce(
      (s, e) => {Name}Aggregate.evolve(s, e),
      {Name}Aggregate.initialState()
    );
    return new {Name}Aggregate(state, clock);
  }

  // Command handler
  doSomething(command: DoSomethingCommand): Result<SomethingDoneEvent, {Name}Error> {
    // Check preconditions
    if (this.state.status !== "active") {
      return Err({ 
        type: "INVALID_{NAME}_STATE", 
        current: this.state.status, 
        expected: "active" 
      });
    }

    return Ok(deepFreeze({
      type: "SOMETHING_DONE",
      {name}Id: this.state.id,
      occurredAt: this.clock.timestamp(),
    }));
  }

  // Pure state evolution function
  private static evolve(state: {Name}State, event: {Name}Event): {Name}State {
    switch (event.type) {
      case "{NAME}_CREATED":
        return deepFreeze({
          id: event.{name}Id,
          name: event.name,
          status: "active",
          createdAt: event.createdAt,
          updatedAt: event.createdAt,
        });
      
      case "SOMETHING_DONE":
        return deepFreeze({
          ...state,
          updatedAt: event.occurredAt,
        });

      // Exhaustive - TypeScript will error if cases are missing
    }
  }

  private static initialState(): {Name}State {
    return deepFreeze({
      id: "" as {Name}Id,
      name: "",
      status: "pending",
      createdAt: "",
      updatedAt: "",
    });
  }

  // Getters for state (read-only)
  get id(): {Name}Id { return this.state.id; }
  get name(): string { return this.state.name; }
  get status(): {Name}Status { return this.state.status; }
}
```

## Creating Events

```typescript
// modules/{name}/src/domain/{name}.events.ts

import type { {Name}Id, TenantId } from "@civis/kernel/types";

export type {Name}Event =
  | {Name}CreatedEvent
  | {Name}UpdatedEvent
  | {Name}ArchivedEvent;

export interface {Name}CreatedEvent {
  readonly type: "{NAME}_CREATED";
  readonly {name}Id: {Name}Id;
  readonly tenantId: TenantId;
  readonly name: string;
  readonly createdAt: string;
}

export interface {Name}UpdatedEvent {
  readonly type: "{NAME}_UPDATED";
  readonly {name}Id: {Name}Id;
  readonly changes: Readonly<{
    name?: string;
  }>;
  readonly updatedAt: string;
}

export interface {Name}ArchivedEvent {
  readonly type: "{NAME}_ARCHIVED";
  readonly {name}Id: {Name}Id;
  readonly reason: string;
  readonly archivedAt: string;
}

// Event type guards
export function is{Name}Event(event: unknown): event is {Name}Event {
  return (
    typeof event === "object" &&
    event !== null &&
    "type" in event &&
    typeof (event as { type: unknown }).type === "string" &&
    (event as { type: string }).type.startsWith("{NAME}_")
  );
}
```

## Creating Errors

```typescript
// modules/{name}/src/domain/{name}.errors.ts

import type { DomainErrorBase } from "@civis/kernel/errors";
import type { {Name}Id } from "@civis/kernel/types";

export type {Name}Error =
  | {Name}NotFoundError
  | {Name}NameRequiredError
  | Invalid{Name}StateError
  | {Name}AlreadyExistsError;

export interface {Name}NotFoundError extends DomainErrorBase {
  readonly type: "{NAME}_NOT_FOUND";
  readonly {name}Id: {Name}Id;
}

export interface {Name}NameRequiredError extends DomainErrorBase {
  readonly type: "{NAME}_NAME_REQUIRED";
}

export interface Invalid{Name}StateError extends DomainErrorBase {
  readonly type: "INVALID_{NAME}_STATE";
  readonly current: string;
  readonly expected: string;
}

export interface {Name}AlreadyExistsError extends DomainErrorBase {
  readonly type: "{NAME}_ALREADY_EXISTS";
  readonly identifier: string;
}

// Error constructors
export function {name}NotFound({name}Id: {Name}Id): {Name}NotFoundError {
  return Object.freeze({
    type: "{NAME}_NOT_FOUND",
    message: `{Name} '${String({name}Id)}' not found`,
    {name}Id,
  });
}
```

## Creating a Use Case

```typescript
// modules/{name}/src/application/create-{name}.ts

import { type Result, Ok, Err, flatMap } from "@civis/kernel/types";
import type { Clock } from "@civis/kernel/time";
import type { EventStore } from "@civis/event-sourcing";
import { {Name}Aggregate } from "../domain/{name}.aggregate.js";
import type { {Name}CreatedEvent } from "../domain/{name}.events.js";
import type { {Name}Error } from "../domain/{name}.errors.js";

export interface Create{Name}Command {
  readonly tenantId: TenantId;
  readonly name: string;
  readonly createdBy: UserId;
}

export interface Create{Name}Dependencies {
  readonly eventStore: EventStore;
  readonly clock: Clock;
}

export async function create{Name}(
  command: Create{Name}Command,
  deps: Create{Name}Dependencies
): Promise<Result<{Name}CreatedEvent, {Name}Error>> {
  const { eventStore, clock } = deps;

  // Create the aggregate and get the event
  const eventResult = {Name}Aggregate.create(command, clock);
  
  if (!eventResult.ok) {
    return eventResult;
  }

  const event = eventResult.value;

  // Persist the event
  await eventStore.append({
    streamId: event.{name}Id,
    streamType: "{name}",
    events: [event],
    expectedVersion: 0,
  });

  return Ok(event);
}
```

## Creating API Routes

```typescript
// modules/{name}/src/api/{name}.routes.ts

import { Hono } from "hono";
import { z } from "zod";
import { validateOrThrow } from "@civis/kernel/validation";
import { TenantIdSchema, UserIdSchema } from "@civis/kernel/types";
import type { AppEnv } from "@civis/api/types";
import { create{Name} } from "../application/create-{name}.js";
import { get{Name} } from "../application/get-{name}.js";

// Request schemas
const Create{Name}RequestSchema = z.object({
  name: z.string().min(1).max(500),
});

const {Name}ParamsSchema = z.object({
  {name}Id: z.string().uuid(),
});

// Routes
export const {name}Routes = new Hono<AppEnv>();

{name}Routes.post("/", async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const body = validateOrThrow(Create{Name}RequestSchema, await c.req.json());

  const result = await create{Name}(
    {
      tenantId,
      name: body.name,
      createdBy: userId,
    },
    c.get("deps")
  );

  if (!result.ok) {
    return c.json({ error: result.error }, 400);
  }

  return c.json({ id: result.value.{name}Id }, 201);
});

{name}Routes.get("/:id", async (c) => {
  const tenantId = c.get("tenantId");
  const params = validateOrThrow({Name}ParamsSchema, c.req.param());

  const result = await get{Name}(
    { tenantId, {name}Id: params.{name}Id },
    c.get("deps")
  );

  if (!result.ok) {
    if (result.error.type === "{NAME}_NOT_FOUND") {
      return c.json({ error: result.error }, 404);
    }
    return c.json({ error: result.error }, 400);
  }

  return c.json(result.value);
});
```

## Creating Tests

```typescript
// modules/{name}/src/domain/__tests__/{name}.aggregate.test.ts

import { describe, it, expect, beforeEach } from "vitest";
import { fc } from "@fast-check/vitest";
import { FixedClock } from "@civis/kernel/time";
import { {Name}Aggregate } from "../{name}.aggregate.js";

describe("{Name}Aggregate", () => {
  const clock = FixedClock.at("2024-01-01T00:00:00Z");

  describe("create", () => {
    it("creates a {name} with valid data", () => {
      const result = {Name}Aggregate.create(
        { tenantId: "tenant-1" as TenantId, name: "Test {Name}" },
        clock
      );

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.type).toBe("{NAME}_CREATED");
        expect(result.value.name).toBe("Test {Name}");
      }
    });

    it("rejects empty name", () => {
      const result = {Name}Aggregate.create(
        { tenantId: "tenant-1" as TenantId, name: "" },
        clock
      );

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.type).toBe("{NAME}_NAME_REQUIRED");
      }
    });

    // Property-based test
    it.prop([fc.string({ minLength: 1, maxLength: 500 })])(
      "accepts any non-empty name up to 500 chars",
      (name) => {
        const result = {Name}Aggregate.create(
          { tenantId: "tenant-1" as TenantId, name },
          clock
        );
        expect(result.ok).toBe(true);
      }
    );
  });

  describe("reconstitute", () => {
    it("rebuilds state from events", () => {
      const events = [
        {
          type: "{NAME}_CREATED" as const,
          {name}Id: "123" as {Name}Id,
          tenantId: "tenant-1" as TenantId,
          name: "Test",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ];

      const aggregate = {Name}Aggregate.reconstitute(events, clock);

      expect(aggregate.id).toBe("123");
      expect(aggregate.name).toBe("Test");
      expect(aggregate.status).toBe("active");
    });
  });
});
```

## Repository Implementation

```typescript
// modules/{name}/src/infrastructure/{name}.repository.ts

import type { Result } from "@civis/kernel/types";
import { Ok, Err } from "@civis/kernel/types";
import { validate } from "@civis/kernel/validation";
import type { Database } from "@civis/api/database";
import { {name}NotFound } from "../domain/{name}.errors.js";
import type { {Name}ReadModel } from "../domain/{name}.types.js";
import type { {Name}Id, TenantId } from "@civis/kernel/types";
import { {Name}ReadModelSchema } from "./schemas.js";

export interface {Name}Repository {
  findById(tenantId: TenantId, id: {Name}Id): Promise<Result<{Name}ReadModel, {Name}NotFoundError>>;
  findAll(tenantId: TenantId, options: PaginationOptions): Promise<PaginatedResult<{Name}ReadModel>>;
  save(model: {Name}ReadModel): Promise<void>;
}

export function create{Name}Repository(db: Database): {Name}Repository {
  return {
    async findById(tenantId, id) {
      const row = await db.query.{name}s.findFirst({
        where: and(
          eq({name}s.id, id),
          eq({name}s.tenantId, tenantId)
        ),
      });

      if (!row) {
        return Err({name}NotFound(id));
      }

      // Validate even data from our own database
      const validated = validate({Name}ReadModelSchema, row);
      if (!validated.ok) {
        throw new Error(`Corrupted data for {name} ${id}`);
      }

      return Ok(validated.value);
    },

    async findAll(tenantId, options) {
      const { cursor, limit = 20 } = options;

      const rows = await db.query.{name}s.findMany({
        where: and(
          eq({name}s.tenantId, tenantId),
          cursor ? gt({name}s.id, cursor) : undefined
        ),
        orderBy: asc({name}s.id),
        limit: limit + 1, // Fetch one extra to check for next page
      });

      const hasMore = rows.length > limit;
      const items = hasMore ? rows.slice(0, -1) : rows;
      const nextCursor = hasMore ? items[items.length - 1]?.id : undefined;

      return {
        items: items.map(row => validate({Name}ReadModelSchema, row).value),
        nextCursor,
        hasMore,
      };
    },

    async save(model) {
      await db.insert({name}s)
        .values(model)
        .onConflictDoUpdate({
          target: {name}s.id,
          set: model,
        });
    },
  };
}
```