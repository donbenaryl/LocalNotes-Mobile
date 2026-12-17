import en from '../locales/en';

type Dict = Record<string, unknown>;

describe('collections.move locale keys', () => {
  const root = en as unknown as Dict;
  const collections = (root.translation as Dict | undefined)?.collections ?? root.collections;
  const move = (collections as Dict).move as Dict;

  it.each(['moveHere', 'topLevel', 'back', 'currentLocation', 'emptyLevel', 'openA11y'])(
    'defines %s',
    (key) => {
      expect(typeof move[key]).toBe('string');
    },
  );

  it('uses the {{name}} interpolation in moveHere', () => {
    expect(move.moveHere).toBe('Move into {{name}}');
  });
});
