"use client";

import { useState } from "react";
import { ResultDialog } from "@/components/ui/ResultDialog";
import type { AccountWithPassword } from "@/lib/types";

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5.25" y="5.25" width="8" height="8" rx="1.25" />
      <path d="M10.75 5.25V3.5a.75.75 0 0 0-.75-.75H3.5a.75.75 0 0 0-.75.75V10c0 .41.34.75.75.75h1.75" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

export function TemporaryPasswordDialog({
  account,
  title,
  onClose,
}: {
  account: AccountWithPassword | null;
  title: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account.temporaryPassword);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function close() {
    setCopied(false);
    onClose();
  }

  const person = account?.role === "teacher" ? "Nauczyciel" : "Uczeń";

  return (
    <ResultDialog open={account !== null} title={title} onClose={close}>
      {account && (
        <>
          <dl className="grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-3">
            <dt className="text-gray-500">Login</dt>
            <dd className="font-medium text-gray-900">{account.username}</dd>
            <dt className="text-gray-500">Hasło jednorazowe</dt>
            <dd>
              <div className="inline-flex items-center gap-1 rounded-sm border border-infiro-border bg-background py-1 pr-1 pl-3">
                <span className="font-mono text-base leading-none tracking-wide text-gray-900 select-all">
                  {account.temporaryPassword}
                </span>
                <button
                  type="button"
                  onClick={copy}
                  aria-label={copied ? "Skopiowano hasło" : "Kopiuj hasło"}
                  title={copied ? "Skopiowano" : "Kopiuj hasło"}
                  className={`flex h-8 w-8 items-center justify-center rounded-sm hover:bg-white ${
                    copied ? "text-tone-good" : "text-gray-500 hover:text-infiro-navy"
                  }`}
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                </button>
              </div>
              <span role="status" className="sr-only">
                {copied ? "Skopiowano hasło" : ""}
              </span>
            </dd>
          </dl>
          <p className="mt-4">
            Zapisz hasło teraz – po zamknięciu tego okna nie da się go ponownie wyświetlić. {person} ustawi własne
            hasło przy pierwszym logowaniu.
          </p>
        </>
      )}
    </ResultDialog>
  );
}
