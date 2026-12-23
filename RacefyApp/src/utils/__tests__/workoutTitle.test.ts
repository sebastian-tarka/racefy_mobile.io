import { workoutTitle } from '../workoutTitle';

describe('workoutTitle', () => {
  it('does not repeat a day label the name already starts with', () => {
    expect(workoutTitle('Day 2', 'Day 2 · PULL (Back)')).toBe('Day 2 · PULL (Back)');
    expect(workoutTitle('Dzień 1', 'dzień 1 - push')).toBe('dzień 1 - push');
  });

  it('adds the label otherwise, also when it is only a prefix of another number', () => {
    expect(workoutTitle('Day 2', 'PULL')).toBe('Day 2 · PULL');
    expect(workoutTitle('Day 1', 'Day 10 · Legs')).toBe('Day 1 · Day 10 · Legs');
  });
});
