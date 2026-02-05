import Ajv, { type ValidateFunction, type ErrorObject } from "ajv";
import addFormatsModule from "ajv-formats";
import addMetaSchema2020Module from "ajv/dist/refs/json-schema-2020-12/index.js";
import { Err, Ok, type Result } from "@juris/kernel/types";
import type { SchemaRegistry } from "../types/interfaces.js";
import { isBackwardCompatible } from "./compatibility.js";

type ValidatorWithErrors = ValidateFunction & { errors?: ErrorObject[] | null };

const addMetaSchema2020 = addMetaSchema2020Module as unknown as
  | ((this: Ajv, $data?: boolean) => Ajv)
  | { default?: (this: Ajv, $data?: boolean) => Ajv };

const addFormats = addFormatsModule as unknown as
  | ((ajv: Ajv) => Ajv)
  | { default?: (ajv: Ajv) => Ajv };

interface SchemaEntry {
  readonly schema: object;
  readonly validator: ValidatorWithErrors;
}

export class JsonSchemaRegistry implements SchemaRegistry {
  private readonly ajv: Ajv;
  private readonly schemas: Map<string, Map<number, SchemaEntry>>;

  constructor() {
    this.ajv = new Ajv({ allErrors: true, strict: false, allowUnionTypes: true });
    const addFormatsFn = typeof addFormats === "function" ? addFormats : addFormats.default;
    addFormatsFn?.(this.ajv);
    const addMetaSchema2020Fn =
      typeof addMetaSchema2020 === "function" ? addMetaSchema2020 : addMetaSchema2020.default;
    if (!addMetaSchema2020Fn) {
      throw new Error("Ajv 2020-12 meta schema loader not available");
    }
    addMetaSchema2020Fn.call(this.ajv);
    this.schemas = new Map();
  }

  register(eventType: string, eventVersion: number, schema: object): void {
    const typeMap = this.schemas.get(eventType) ?? new Map<number, SchemaEntry>();
    const validator = this.ajv.compile(schema) as ValidatorWithErrors;
    typeMap.set(eventVersion, { schema, validator });
    this.schemas.set(eventType, typeMap);
  }

  validate<TPayload>(eventType: string, eventVersion: number, payload: TPayload): Result<TPayload, string> {
    const typeMap = this.schemas.get(eventType);
    if (!typeMap) {
      return Err(`Schema not registered for ${eventType}`);
    }
    const entry = typeMap.get(eventVersion);
    if (!entry) {
      return Err(`Schema not registered for ${eventType} v${eventVersion}`);
    }
    const valid = entry.validator(payload);
    if (!valid) {
      const message = entry.validator.errors?.map((e: ErrorObject) => e.message ?? "unknown").join(", ") ??
        "invalid";
      return Err(message);
    }
    return Ok(payload);
  }

  checkCompatibility(eventType: string, newVersion: number, schema: object): Result<true, string> {
    const typeMap = this.schemas.get(eventType);
    if (!typeMap) {
      return Ok(true);
    }

    const previousVersion = newVersion - 1;
    const previous = typeMap.get(previousVersion);
    if (!previous) {
      return Ok(true);
    }

    const compatible = isBackwardCompatible(previous.schema as Record<string, unknown>, schema as Record<string, unknown>);
    if (!compatible) {
      return Err(`Schema ${eventType} v${newVersion} is not backward compatible with v${previousVersion}`);
    }

    return Ok(true);
  }
}
