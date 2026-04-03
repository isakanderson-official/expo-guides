import { evaluateAudience } from '../src/engine/audience';
import { AudienceFilter } from '../src/types';

describe('evaluateAudience', () => {
  const user = {
    plan: 'pro',
    age: 28,
    name: 'Isak',
    tags: ['beta', 'mobile'],
    country: 'US',
  };

  // ─── Simple rules ──────────────────────────────────────────────────

  describe('eq operator', () => {
    it('matches equal string values', () => {
      expect(evaluateAudience({ property: 'plan', operator: 'eq', value: 'pro' }, user)).toBe(true);
    });

    it('rejects non-equal values', () => {
      expect(evaluateAudience({ property: 'plan', operator: 'eq', value: 'free' }, user)).toBe(false);
    });
  });

  describe('neq operator', () => {
    it('matches non-equal values', () => {
      expect(evaluateAudience({ property: 'plan', operator: 'neq', value: 'free' }, user)).toBe(true);
    });

    it('rejects equal values', () => {
      expect(evaluateAudience({ property: 'plan', operator: 'neq', value: 'pro' }, user)).toBe(false);
    });
  });

  describe('numeric operators', () => {
    it('gt works', () => {
      expect(evaluateAudience({ property: 'age', operator: 'gt', value: 25 }, user)).toBe(true);
      expect(evaluateAudience({ property: 'age', operator: 'gt', value: 28 }, user)).toBe(false);
    });

    it('lt works', () => {
      expect(evaluateAudience({ property: 'age', operator: 'lt', value: 30 }, user)).toBe(true);
      expect(evaluateAudience({ property: 'age', operator: 'lt', value: 28 }, user)).toBe(false);
    });

    it('gte works', () => {
      expect(evaluateAudience({ property: 'age', operator: 'gte', value: 28 }, user)).toBe(true);
      expect(evaluateAudience({ property: 'age', operator: 'gte', value: 29 }, user)).toBe(false);
    });

    it('lte works', () => {
      expect(evaluateAudience({ property: 'age', operator: 'lte', value: 28 }, user)).toBe(true);
      expect(evaluateAudience({ property: 'age', operator: 'lte', value: 27 }, user)).toBe(false);
    });

    it('returns false for non-numeric comparisons', () => {
      expect(evaluateAudience({ property: 'name', operator: 'gt', value: 10 }, user)).toBe(false);
    });
  });

  describe('contains operator', () => {
    it('works on strings', () => {
      expect(evaluateAudience({ property: 'name', operator: 'contains', value: 'sa' }, user)).toBe(true);
      expect(evaluateAudience({ property: 'name', operator: 'contains', value: 'xyz' }, user)).toBe(false);
    });

    it('works on arrays', () => {
      expect(evaluateAudience({ property: 'tags', operator: 'contains', value: 'beta' }, user)).toBe(true);
      expect(evaluateAudience({ property: 'tags', operator: 'contains', value: 'alpha' }, user)).toBe(false);
    });
  });

  describe('not_contains operator', () => {
    it('works on strings', () => {
      expect(evaluateAudience({ property: 'name', operator: 'not_contains', value: 'xyz' }, user)).toBe(true);
      expect(evaluateAudience({ property: 'name', operator: 'not_contains', value: 'sa' }, user)).toBe(false);
    });
  });

  describe('in operator', () => {
    it('checks if user value is in target array', () => {
      expect(evaluateAudience({ property: 'country', operator: 'in', value: ['US', 'CA', 'UK'] }, user)).toBe(true);
      expect(evaluateAudience({ property: 'country', operator: 'in', value: ['DE', 'FR'] }, user)).toBe(false);
    });
  });

  describe('exists operator', () => {
    it('returns true for existing properties', () => {
      expect(evaluateAudience({ property: 'name', operator: 'exists' }, user)).toBe(true);
    });

    it('returns false for missing properties', () => {
      expect(evaluateAudience({ property: 'email', operator: 'exists' }, user)).toBe(false);
    });
  });

  // ─── Combinators ──────────────────────────────────────────────────

  describe('AND combinator', () => {
    it('requires all rules to match', () => {
      const filter: AudienceFilter = {
        and: [
          { property: 'plan', operator: 'eq', value: 'pro' },
          { property: 'age', operator: 'gte', value: 18 },
        ],
      };
      expect(evaluateAudience(filter, user)).toBe(true);
    });

    it('fails if any rule does not match', () => {
      const filter: AudienceFilter = {
        and: [
          { property: 'plan', operator: 'eq', value: 'pro' },
          { property: 'age', operator: 'gt', value: 30 },
        ],
      };
      expect(evaluateAudience(filter, user)).toBe(false);
    });
  });

  describe('OR combinator', () => {
    it('requires at least one rule to match', () => {
      const filter: AudienceFilter = {
        or: [
          { property: 'plan', operator: 'eq', value: 'free' },
          { property: 'age', operator: 'gte', value: 18 },
        ],
      };
      expect(evaluateAudience(filter, user)).toBe(true);
    });

    it('fails if no rules match', () => {
      const filter: AudienceFilter = {
        or: [
          { property: 'plan', operator: 'eq', value: 'free' },
          { property: 'age', operator: 'gt', value: 30 },
        ],
      };
      expect(evaluateAudience(filter, user)).toBe(false);
    });
  });

  describe('nested combinators', () => {
    it('handles AND inside OR', () => {
      const filter: AudienceFilter = {
        or: [
          {
            and: [
              { property: 'plan', operator: 'eq', value: 'pro' },
              { property: 'country', operator: 'eq', value: 'US' },
            ],
          },
          { property: 'age', operator: 'gt', value: 50 },
        ],
      };
      expect(evaluateAudience(filter, user)).toBe(true);
    });
  });
});
