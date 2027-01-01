/** One tap picks a single day; a later tap on a later day stretches it into a range. */
export const pickRange = (from: string, to: string, day: string): [string, string] =>
  from && from === to && day > from ? [from, day] : [day, day];
