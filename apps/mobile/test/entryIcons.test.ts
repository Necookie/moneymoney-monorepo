import { describe, expect, it } from 'vitest';
import { accountIcon, categoryIcon } from '../src/lib/entryIcons';

describe('entry icons', () => {
  it('maps the icon key saved on a category', () => {
    expect(categoryIcon({ icon: 'utensils', kind: 'expense' })).toBe('food');
    expect(categoryIcon({ icon: 'briefcase', kind: 'income' })).toBe('briefcase');
  });

  it('falls back to a tag for missing or unknown keys', () => {
    expect(categoryIcon(null)).toBe('tag');
    expect(categoryIcon({ icon: null, kind: 'expense' })).toBe('tag');
    expect(categoryIcon({ icon: 'something-new', kind: 'expense' })).toBe('tag');
  });

  it('has an icon for each kind of account', () => {
    expect(accountIcon('ewallet')).toBe('smartphone');
    expect(accountIcon('credit')).toBe('credit-card');
  });
});
