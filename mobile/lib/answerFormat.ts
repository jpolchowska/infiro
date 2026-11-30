export type AnswerFormat = 'number' | 'fraction';

export function mapAnswerFormat(raw: string | undefined): AnswerFormat {
  return raw === 'fraction' ? 'fraction' : 'number';
}
