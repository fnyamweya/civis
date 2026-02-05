declare module "vitest";
declare module "vitest/config";
declare module "yaml";
declare module "semver";
declare module "ajv" {
  export type ValidateFunction = (data: unknown) => boolean;
  export type ErrorObject = { message?: string | null };
  export default class Ajv {
    constructor(options?: Record<string, unknown>);
    compile(schema: object): ValidateFunction;
  }
}
