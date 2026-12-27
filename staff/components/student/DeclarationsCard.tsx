"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { documentPdfUrl, getStudentDeclarations } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import {
  activationStatusLabel,
  confirmationMethodLabel,
  confirmedByLabel,
  documentLabel,
} from "@/lib/labels";
import type { AcceptedDocument } from "@/lib/types";
import { useApiData } from "@/hooks/useApiData";

const NUMBERED_VERSION = /^\d+(\.\d+)*$/;

function DocumentVersion({ document }: { document: AcceptedDocument }) {
  const text = `${documentLabel(document.kind)}, wersja ${document.version}`;
  if (!NUMBERED_VERSION.test(document.version)) return <span className="text-gray-900">{text}</span>;

  return (
    <a href={documentPdfUrl(document)} title="Pobierz PDF" className="font-medium text-infiro-navy hover:underline">
      {text}
    </a>
  );
}

export function DeclarationsCard({ studentId }: { studentId: number }) {
  const { state } = useApiData((token) => getStudentDeclarations(token, studentId), String(studentId));

  if (state.status === "loading") {
    return (
      <Card title="Formalności">
        <p className="text-sm text-gray-400">Wczytywanie…</p>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card title="Formalności">
        <ErrorMessage message={state.message} />
      </Card>
    );
  }

  const { status, declarations } = state.data;
  const { label, variant } = activationStatusLabel(status);

  return (
    <Card title="Formalności" aside={<Badge variant={variant}>{label}</Badge>}>
      {declarations.length === 0 ? (
        <p className="text-sm text-gray-400">Nie złożono jeszcze żadnych oświadczeń.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-100">
          {declarations.map((declaration) => (
            <li key={declaration.id} className="py-4 text-sm first:pt-0 last:pb-0">
              <p className="font-medium text-gray-900">{formatDateTime(declaration.createdAt)}</p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {declaration.documents.map((document) => (
                  <li key={document.kind}>
                    <DocumentVersion document={document} />
                  </li>
                ))}
              </ul>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-gray-500">Kto potwierdził</dt>
                <dd className="text-gray-900">{confirmedByLabel(declaration.confirmedBy)}</dd>
                <dt className="text-gray-500">Sposób</dt>
                <dd className="text-gray-900">{confirmationMethodLabel(declaration.method)}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
