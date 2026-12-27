"use client";

import { Fragment } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { documentPdfUrl, getStudentDeclarations } from "@/lib/data";
import { formatDate } from "@/lib/format";
import {
  activationStatusLabel,
  confirmationMethodLabel,
  confirmedByLabel,
  documentLabel,
} from "@/lib/labels";
import type { AcceptedDocument, Declaration } from "@/lib/types";
import { useApiData } from "@/hooks/useApiData";

const NUMBERED_VERSION = /^\d+(\.\d+)*$/;
const DOCUMENT_LINK = "font-medium text-infiro-navy hover:underline";

function hasPdf(document: AcceptedDocument): boolean {
  return NUMBERED_VERSION.test(document.version);
}

function LatestDeclaration({ declaration }: { declaration: Declaration }) {
  const details = [
    ["Data", formatDate(declaration.createdAt)],
    ["Kto", confirmedByLabel(declaration.confirmedBy)],
    ["Sposób", confirmationMethodLabel(declaration.method)],
  ];

  return (
    <>
      <dl className="flex flex-wrap justify-between gap-3">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">{label}</dt>
            <dd className="mt-1 text-sm text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-5 flex flex-col divide-y divide-gray-100 border-t border-gray-100">
        {declaration.documents.map((document) => (
          <li key={document.kind} className="flex items-center gap-4 py-3 text-sm last:pb-0">
            <span className="flex-1 text-gray-600">{documentLabel(document.kind)}</span>
            <span className="font-medium text-gray-900">{document.version}</span>
            {hasPdf(document) && (
              <a href={documentPdfUrl(document)} className={DOCUMENT_LINK}>
                PDF &rsaquo;
              </a>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function EarlierDeclarations({ declarations }: { declarations: Declaration[] }) {
  return (
    <div className="mt-5 border-t border-gray-100 pt-4">
      <h3 className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">Wcześniejsze</h3>
      <ul className="mt-2 flex flex-col divide-y divide-gray-100">
        {declarations.map((declaration) => (
          <li key={declaration.id} className="py-2.5 text-sm last:pb-0">
            <p className="flex justify-between gap-4 text-gray-600">
              <span>{formatDate(declaration.createdAt)}</span>
              <span>{confirmedByLabel(declaration.confirmedBy)}</span>
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {declaration.documents.map((document, index) => (
                <Fragment key={document.kind}>
                  {index > 0 && ", "}
                  {hasPdf(document) ? (
                    <a href={documentPdfUrl(document)} className="hover:text-infiro-navy hover:underline">
                      {documentLabel(document.kind)} {document.version}
                    </a>
                  ) : (
                    `${documentLabel(document.kind)} ${document.version}`
                  )}
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </div>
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
  const [latest, ...earlier] = declarations;
  const { label, variant } = activationStatusLabel(status);

  return (
    <Card title="Formalności" aside={<Badge variant={variant}>{label}</Badge>}>
      {latest === undefined ? (
        <p className="text-sm text-gray-400">Nie złożono jeszcze żadnych oświadczeń.</p>
      ) : (
        <>
          <LatestDeclaration declaration={latest} />
          {earlier.length > 0 && <EarlierDeclarations declarations={earlier} />}
        </>
      )}
    </Card>
  );
}
