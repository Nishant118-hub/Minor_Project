import AppError from '../utils/AppError.js';

function text(value, field, required, maxLength) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new AppError(`${field} must be a non-empty string up to ${maxLength} characters.`, 400);
  }
  return value.trim();
}

export function validateDepartmentCreate(payload = {}) {
  const name = text(payload.name, 'Name', true, 100);
  const description = payload.description === undefined || payload.description === '' ? '' : text(payload.description, 'Description', false, 500);
  const manager = typeof payload.manager === 'string' && payload.manager.trim() ? payload.manager.trim() : null;
  if (!manager) {
    throw new AppError('An active manager must be assigned when creating a department.', 400);
  }
  return { name, description, manager };
}

export function validateDepartmentUpdate(payload = {}) {
  const values = {};
  if (payload.name !== undefined) values.name = text(payload.name, 'Name', false, 100);
  if (payload.description !== undefined) {
    values.description = payload.description === '' ? '' : text(payload.description, 'Description', false, 500);
  }
  if (payload.manager !== undefined) {
    values.manager = typeof payload.manager === 'string' && payload.manager.trim() ? payload.manager.trim() : null;
  }
  if (!Object.keys(values).length) throw new AppError('Provide at least one valid field to update.', 400);
  return values;
}
