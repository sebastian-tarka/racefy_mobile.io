import { getSportIcon } from '../sportIcon';

describe('getSportIcon', () => {
  it('reads the slug, not the translated name', () => {
    expect(getSportIcon({ slug: 'strength-training', name: 'Trening siłowy' })).toBe(
      'barbell-outline',
    );
    expect(getSportIcon({ slug: 'mountain-biking', name: 'Kolarstwo górskie' })).toBe(
      'bicycle-outline',
    );
    expect(getSportIcon({ slug: 'running', name: 'Bieganie' })).toBe('walk-outline');
  });

  it('falls back to the name, and to a generic icon', () => {
    expect(getSportIcon('Swimming')).toBe('water-outline');
    expect(getSportIcon(undefined)).toBe('fitness-outline');
  });
});
