import Ajv, {} from "ajv";
import addFormatsModule from "ajv-formats";
import addMetaSchema2020Module from "ajv/dist/refs/json-schema-2020-12/index.js";
import { Err, Ok } from "@juris/kernel/types";
import { isBackwardCompatible } from "./compatibility.js";
const addMetaSchema2020 = addMetaSchema2020Module;
const addFormats = addFormatsModule;
export class JsonSchemaRegistry {
    ajv;
    schemas;
    constructor() {
        this.ajv = new Ajv({ allErrors: true, strict: false, allowUnionTypes: true });
        const addFormatsFn = typeof addFormats === "function" ? addFormats : addFormats.default;
        addFormatsFn?.(this.ajv);
        const addMetaSchema2020Fn = typeof addMetaSchema2020 === "function" ? addMetaSchema2020 : addMetaSchema2020.default;
        if (!addMetaSchema2020Fn) {
            throw new Error("Ajv 2020-12 meta schema loader not available");
        }
        addMetaSchema2020Fn.call(this.ajv);
        this.schemas = new Map();
    }
    register(eventType, eventVersion, schema) {
        const typeMap = this.schemas.get(eventType) ?? new Map();
        const validator = this.ajv.compile(schema);
        typeMap.set(eventVersion, { schema, validator });
        this.schemas.set(eventType, typeMap);
    }
    validate(eventType, eventVersion, payload) {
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
            const message = entry.validator.errors?.map((e) => e.message ?? "unknown").join(", ") ??
                "invalid";
            return Err(message);
        }
        return Ok(payload);
    }
    checkCompatibility(eventType, newVersion, schema) {
        const typeMap = this.schemas.get(eventType);
        if (!typeMap) {
            return Ok(true);
        }
        const previousVersion = newVersion - 1;
        const previous = typeMap.get(previousVersion);
        if (!previous) {
            return Ok(true);
        }
        const compatible = isBackwardCompatible(previous.schema, schema);
        if (!compatible) {
            return Err(`Schema ${eventType} v${newVersion} is not backward compatible with v${previousVersion}`);
        }
        return Ok(true);
    }
}
//# sourceMappingURL=registry.js.map