// Validates a model reply against the JSON schema we sent with the request.
//
// Structured outputs already ask OpenAI to follow the schema, but every reply is
// still checked here: a custom model, a cut-off stream or a model that ignores
// `strict` can return JSON that parses but does not fit. Errors are short and
// path-based ("points[2].heading: missing") so they can be sent back to the
// model for one repair attempt.
//
// Supports the subset of JSON Schema our schemas use: type (object, array,
// string, number, integer, boolean), properties, required, additionalProperties
// false, items, minItems, maxItems, enum, minLength. With `nonEmpty`, every string
// must have visible text: an empty heading or summary is useless even if it "fits".

export interface Schema {
  type?: string;
  anyOf?: Schema[];
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: Schema;
  minItems?: number;
  maxItems?: number;
  enum?: unknown[];
  minLength?: number;
  description?: string;
}

const MAX_ERRORS = 8;

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

export interface ValidateOptions {
  /** Treat every string as minLength 1 (after trimming). */
  nonEmpty?: boolean;
}

function check(value: unknown, schema: Schema, path: string, errors: string[], opt: ValidateOptions) {
  if (errors.length >= MAX_ERRORS) return;
  const at = path || '(root)';

  if (schema.anyOf) {
    if (!schema.anyOf.some((option) => validate(value, option, opt).length === 0)) {
      errors.push(`${at}: does not match an allowed shape`);
    }
    return;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${at}: must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`);
    return;
  }

  switch (schema.type) {
    case 'null':
      if (value !== null) errors.push(`${at}: expected null`);
      return;
    case 'object': {
      if (typeOf(value) !== 'object') {
        errors.push(`${at}: expected an object, got ${typeOf(value)}`);
        return;
      }
      const obj = value as Record<string, unknown>;
      for (const key of schema.required ?? []) {
        if (!(key in obj)) errors.push(`${path ? `${path}.` : ''}${key}: missing`);
      }
      if (schema.additionalProperties === false) {
        for (const key of Object.keys(obj)) {
          if (!schema.properties?.[key]) errors.push(`${path ? `${path}.` : ''}${key}: not allowed`);
        }
      }
      for (const [key, sub] of Object.entries(schema.properties ?? {})) {
        if (key in obj) check(obj[key], sub, path ? `${path}.${key}` : key, errors, opt);
      }
      return;
    }
    case 'array': {
      if (!Array.isArray(value)) {
        errors.push(`${at}: expected an array, got ${typeOf(value)}`);
        return;
      }
      if (schema.minItems !== undefined && value.length < schema.minItems) {
        errors.push(`${at}: needs at least ${schema.minItems} items, got ${value.length}`);
      }
      if (schema.maxItems !== undefined && value.length > schema.maxItems) {
        errors.push(`${at}: allows at most ${schema.maxItems} items, got ${value.length}`);
      }
      if (schema.items) value.forEach((item, i) => check(item, schema.items!, `${path}[${i}]`, errors, opt));
      return;
    }
    case 'string':
      if (typeof value !== 'string') errors.push(`${at}: expected a string, got ${typeOf(value)}`);
      else if (value.trim().length < (schema.minLength ?? (opt.nonEmpty ? 1 : 0))) {
        errors.push(`${at}: must not be empty`);
      }
      return;
    case 'number':
    case 'integer':
      if (typeof value !== 'number' || (schema.type === 'integer' && !Number.isInteger(value))) {
        errors.push(`${at}: expected ${schema.type === 'integer' ? 'an integer' : 'a number'}, got ${typeOf(value)}`);
      }
      return;
    case 'boolean':
      if (typeof value !== 'boolean') errors.push(`${at}: expected a boolean, got ${typeOf(value)}`);
      return;
  }
}

/** Returns a list of problems; an empty list means the value fits the schema. */
export function validate(value: unknown, schema: Schema, opt: ValidateOptions = {}): string[] {
  const errors: string[] = [];
  check(value, schema, '', errors, opt);
  return errors;
}

/** The message sent back to the model, once, when its reply fails validation. */
export function repairText(errors: string[]): string {
  return `Your reply did not pass validation:\n- ${errors.join('\n- ')}\nReply again with JSON that follows the schema exactly and fixes these problems.`;
}

/** Parse a reply and validate it. `errors` is empty when the reply is usable. */
export function parseAndValidate<T>(
  text: string,
  schema: Schema,
  opt: ValidateOptions = { nonEmpty: true },
): { data?: T; errors: string[] } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { errors: [`not valid JSON (${(e as Error).message})`] };
  }
  const errors = validate(data, schema, opt);
  return errors.length ? { errors } : { data: data as T, errors };
}
