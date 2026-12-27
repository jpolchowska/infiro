import { apiFetch } from "@/lib/api";
import type { AcceptedDocument, ActivationStatus, ConfirmedBy, DocumentKind, StudentDeclarations } from "@/lib/types";

const DOCUMENT_KINDS: DocumentKind[] = ["terms", "privacy"];

type RawStudentDeclarations = {
  status: ActivationStatus;
  declarations: {
    id: number;
    confirmed_by: ConfirmedBy;
    method: string;
    documents: Partial<Record<DocumentKind, string>>;
    created_at: string;
  }[];
};

function mapDocuments(raw: Partial<Record<DocumentKind, string>>): AcceptedDocument[] {
  return DOCUMENT_KINDS.flatMap((kind) => {
    const version = raw[kind];
    return version ? [{ kind, version }] : [];
  });
}

export async function getStudentDeclarations(token: string, studentId: number): Promise<StudentDeclarations> {
  const raw = await apiFetch<RawStudentDeclarations>(`/api/admin/students/${studentId}/declarations`, { token });
  return {
    status: raw.status,
    declarations: raw.declarations.map((declaration) => ({
      id: declaration.id,
      confirmedBy: declaration.confirmed_by,
      method: declaration.method,
      documents: mapDocuments(declaration.documents),
      createdAt: declaration.created_at,
    })),
  };
}

export function documentPdfUrl(document: AcceptedDocument): string {
  return `/api/documents/${document.kind}/pdf?version=${encodeURIComponent(document.version)}`;
}
