import { apiFetch, BACKEND_URL } from './api';

export type DocumentKind = 'terms' | 'privacy';

export type DocumentSection = { title: string; paragraphs: string[] };

export type AppDocument = {
  kind: DocumentKind;
  title: string;
  version: string;
  effectiveFrom: string;
  draft: boolean;
  sections: DocumentSection[];
};

type RawDocument = {
  kind: DocumentKind;
  title: string;
  version: string;
  effective_from: string;
  draft: boolean;
  sections: DocumentSection[];
};

export const DOCUMENT_TITLES: Record<DocumentKind, string> = {
  terms: 'Regulamin',
  privacy: 'Polityka prywatności',
};

export async function getDocument(kind: DocumentKind, version?: string): Promise<AppDocument> {
  const query = version ? `?version=${encodeURIComponent(version)}` : '';
  const raw = await apiFetch<RawDocument>(`/api/documents/${kind}${query}`);

  return {
    kind: raw.kind,
    title: raw.title,
    version: raw.version,
    effectiveFrom: raw.effective_from,
    draft: raw.draft,
    sections: raw.sections,
  };
}

export function documentPdfUrl(document: AppDocument): string {
  return `${BACKEND_URL}/api/documents/${document.kind}/pdf?version=${encodeURIComponent(document.version)}`;
}
