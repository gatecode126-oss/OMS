import { pickRange } from '../range';

test('pickRange: single day, then stretch, then restart', () => {
  expect(pickRange('', '', '2027-01-05')).toEqual(['2027-01-05', '2027-01-05']);
  expect(pickRange('2027-01-05', '2027-01-05', '2027-01-08')).toEqual(['2027-01-05', '2027-01-08']);
  expect(pickRange('2027-01-05', '2027-01-05', '2027-01-02')).toEqual(['2027-01-02', '2027-01-02']);
  expect(pickRange('2027-01-05', '2027-01-08', '2027-01-10')).toEqual(['2027-01-10', '2027-01-10']);
});
