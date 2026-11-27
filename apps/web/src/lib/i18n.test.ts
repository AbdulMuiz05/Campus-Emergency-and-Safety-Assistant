import { describe, expect, it } from 'vitest';
import { isRtl, translate } from './i18n';

describe('translate', () => {
  it('returns English strings by default', () => {
    expect(translate('en', 'nav.home')).toBe('Home');
    expect(translate('en', 'success.title')).toBe('Request Sent Successfully!');
  });

  it('returns Urdu strings for the Urdu dictionary', () => {
    expect(translate('ur', 'nav.home')).toBe('ہوم');
    expect(translate('ur', 'nav.signOut')).toBe('سائن آؤٹ');
  });

  it('translates shared navigation and action keys in both languages', () => {
    const keys = ['nav.home', 'nav.signOut', 'common.cancel', 'success.title'];
    for (const key of keys) {
      expect(translate('en', key)).not.toBe(key);
      expect(translate('ur', key)).not.toBe(key);
    }
  });

  it('returns the key itself when it does not exist', () => {
    expect(translate('en', 'does.not.exist')).toBe('does.not.exist');
  });
});

describe('isRtl', () => {
  it('marks Urdu as right-to-left', () => {
    expect(isRtl('ur')).toBe(true);
  });

  it('keeps English left-to-right', () => {
    expect(isRtl('en')).toBe(false);
  });
});
