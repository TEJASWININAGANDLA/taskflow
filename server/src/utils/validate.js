/**
 * Lightweight validation helpers. No heavy dependency needed for this scope.
 */

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (v) => typeof v === 'string' && EMAIL_RE.test(v);

export const isNonEmptyString = (v, max = Infinity) =>
  typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;

/**
 * Validate a request body against a simple field spec.
 * spec = { fieldName: { required, type, max, oneOf, validator, label } }
 * Throws ApiError(400) with the first problem found.
 * Returns a cleaned object with trimmed strings.
 */
export const validate = (body, spec) => {
  const clean = {};
  for (const [field, rules] of Object.entries(spec)) {
    let value = body?.[field];
    const label = rules.label || field;

    if (value === undefined || value === null || value === '') {
      if (rules.required) throw new ApiError(400, `${label} is required.`);
      clean[field] = rules.default ?? null;
      continue;
    }

    if (rules.type === 'string') {
      if (typeof value !== 'string') throw new ApiError(400, `${label} must be text.`);
      value = value.trim();
      if (rules.max && value.length > rules.max)
        throw new ApiError(400, `${label} must be ${rules.max} characters or fewer.`);
      if (rules.min && value.length < rules.min)
        throw new ApiError(400, `${label} must be at least ${rules.min} characters.`);
    }

    if (rules.type === 'email' && !isEmail(value))
      throw new ApiError(400, `${label} must be a valid email address.`);

    if (rules.type === 'int') {
      const n = Number(value);
      if (!Number.isInteger(n)) throw new ApiError(400, `${label} must be an integer.`);
      value = n;
    }

    if (rules.oneOf && !rules.oneOf.includes(value))
      throw new ApiError(400, `${label} must be one of: ${rules.oneOf.join(', ')}.`);

    if (rules.validator && !rules.validator(value))
      throw new ApiError(400, `${label} is invalid.`);

    clean[field] = value;
  }
  return clean;
};
