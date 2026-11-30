export type FractionParts = { whole: string; numerator: string; denominator: string };

export const EMPTY_FRACTION: FractionParts = { whole: '', numerator: '', denominator: '' };

const PART = /^[0-9]{0,4}$/;
const FRACTION = /^(?:([0-9]+) )?([0-9]+)\/([0-9]+)$/;

export function isValidPart(value: string): boolean {
  return PART.test(value);
}

export function hasZeroDenominator({ denominator }: FractionParts): boolean {
  return /^0+$/.test(denominator);
}

function stripLeadingZeros(value: string): string {
  return value.replace(/^0+(?=[0-9])/, '');
}

export function formatFractionAnswer(parts: FractionParts): string | null {
  const { whole, numerator, denominator } = parts;
  if (![whole, numerator, denominator].every(isValidPart)) return null;

  const wholeNumber = stripLeadingZeros(whole);
  if (numerator === '' && denominator === '') return wholeNumber || null;
  if (numerator === '' || denominator === '' || hasZeroDenominator(parts)) return null;

  const fraction = `${stripLeadingZeros(numerator)}/${stripLeadingZeros(denominator)}`;
  return wholeNumber === '' || wholeNumber === '0' ? fraction : `${wholeNumber} ${fraction}`;
}

export function describeFraction(text: string): string | null {
  const match = text.trim().match(FRACTION);
  if (!match) return null;

  const [, whole, numerator, denominator] = match;
  const fraction = `licznik ${numerator}, mianownik ${denominator}`;
  return whole ? `część całkowita ${whole}, ${fraction}` : fraction;
}
