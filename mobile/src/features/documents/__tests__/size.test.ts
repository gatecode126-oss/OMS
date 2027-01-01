import { sizeLabel, totalSize } from '../size';

describe('document sizes', () => {
  it('formats like the web upload', () => expect(sizeLabel(2048)).toBe('2.0 KB'));
  it('sums mixed units and ignores junk', () => {
    expect(totalSize(['14.7 KB', '5.8 KB', undefined, '?'])).toEqual({ value: '20.5', unit: 'KB' });
    expect(totalSize(['1.0 MB', '512 KB'])).toEqual({ value: '1.5', unit: 'MB' });
  });
});
