import { AudienceFilter, AudienceRule, AudienceOperator } from '../types';

/**
 * Evaluate a single audience rule against user properties.
 */
function evaluateRule(
  rule: AudienceRule,
  userProperties: Record<string, unknown>
): boolean {
  const { property, operator, value } = rule;
  const userValue = userProperties[property];

  return applyOperator(userValue, operator, value);
}

/**
 * Apply an operator to compare a user's property value against a target value.
 */
function applyOperator(
  userValue: unknown,
  operator: AudienceOperator,
  targetValue: unknown
): boolean {
  switch (operator) {
    case 'eq':
      return userValue === targetValue;

    case 'neq':
      return userValue !== targetValue;

    case 'gt':
      return typeof userValue === 'number' && typeof targetValue === 'number'
        ? userValue > targetValue
        : false;

    case 'lt':
      return typeof userValue === 'number' && typeof targetValue === 'number'
        ? userValue < targetValue
        : false;

    case 'gte':
      return typeof userValue === 'number' && typeof targetValue === 'number'
        ? userValue >= targetValue
        : false;

    case 'lte':
      return typeof userValue === 'number' && typeof targetValue === 'number'
        ? userValue <= targetValue
        : false;

    case 'contains':
      if (typeof userValue === 'string' && typeof targetValue === 'string') {
        return userValue.includes(targetValue);
      }
      if (Array.isArray(userValue)) {
        return userValue.includes(targetValue);
      }
      return false;

    case 'not_contains':
      if (typeof userValue === 'string' && typeof targetValue === 'string') {
        return !userValue.includes(targetValue);
      }
      if (Array.isArray(userValue)) {
        return !userValue.includes(targetValue);
      }
      return true;

    case 'in':
      return Array.isArray(targetValue) ? targetValue.includes(userValue) : false;

    case 'exists':
      return userValue !== undefined && userValue !== null;

    default:
      return false;
  }
}

/**
 * Evaluate a (potentially nested) audience filter against user properties.
 * Supports AND/OR combinators for complex targeting.
 */
export function evaluateAudience(
  filter: AudienceFilter,
  userProperties: Record<string, unknown>
): boolean {
  // AND combinator
  if ('and' in filter) {
    return filter.and.every((f) => evaluateAudience(f, userProperties));
  }

  // OR combinator
  if ('or' in filter) {
    return filter.or.some((f) => evaluateAudience(f, userProperties));
  }

  // Single rule
  return evaluateRule(filter as AudienceRule, userProperties);
}
