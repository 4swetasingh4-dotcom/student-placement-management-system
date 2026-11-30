import { AppError } from './errorHandler.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body?.[field];
    return value === undefined || value === null || String(value).trim() === '';
  });
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400, { missing });
  }
}

export function validateEmail(email, label = 'email') {
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    throw new AppError(`Please provide a valid ${label}.`, 400);
  }
}

export function validateNumberRange(value, { min, max, label }) {
  const num = Number(value);
  if (Number.isNaN(num) || (min !== undefined && num < min) || (max !== undefined && num > max)) {
    const bounds =
      min !== undefined && max !== undefined
        ? `between ${min} and ${max}`
        : min !== undefined
          ? `at least ${min}`
          : `at most ${max}`;
    throw new AppError(`${label} must be a valid number ${bounds}.`, 400);
  }
  return num;
}

export function validateEnum(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw new AppError(`${label} must be one of: ${allowed.join(', ')}`, 400);
  }
}

export function parsePositiveId(rawId, label = 'ID') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return id;
}
