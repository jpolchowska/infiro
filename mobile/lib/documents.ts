export type DocumentSection = { title: string; paragraphs: string[] };

export type AppDocument = {
  title: string;
  unavailable: string;
  sections: DocumentSection[];
};

export type DocumentKind = 'terms' | 'privacy';

export const DOCUMENTS: Record<DocumentKind, AppDocument> = {
  terms: {
    title: 'Regulamin',
    unavailable: 'Regulamin jeszcze niedostępny',
    sections: [],
  },
  privacy: {
    title: 'Polityka prywatności',
    unavailable: 'Polityka prywatności jeszcze niedostępna',
    sections: [],
  },
};

export function documentFor(kind: string | undefined): AppDocument {
  return kind === 'privacy' ? DOCUMENTS.privacy : DOCUMENTS.terms;
}
