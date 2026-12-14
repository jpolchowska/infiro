"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { inputClass } from "@/components/ui/FormField";
import { DELETE_LINK, TrashIcon } from "@/components/ui/TrashIcon";
import { deleteAccount, resetAccountPassword, setAccountBlocked, updateAccountAgeCategory } from "@/lib/data";
import { AGE_CATEGORIES } from "@/lib/labels";
import type { AccountRole, AccountStatus, AccountWithPassword, AgeCategory } from "@/lib/types";
import { AccountStatusBadge } from "./AccountStatusBadge";
import { TemporaryPasswordDialog } from "./TemporaryPasswordDialog";
import { accountErrorMessage } from "./accountErrors";

const SECONDARY_BUTTON =
  "rounded-sm border border-infiro-border bg-white px-4 py-2 text-sm font-medium text-infiro-navy hover:border-infiro-navy disabled:opacity-50";

const AGE_CATEGORY_OPTIONS = Object.entries(AGE_CATEGORIES) as [AgeCategory, string][];

type AccountState = {
  id: number;
  username: string | null;
  role: AccountRole;
  ageCategory: AgeCategory | null;
  status: AccountStatus | null;
};

type Action = "reset" | "block" | "unblock" | "delete";

export function AccountCard({
  account: initialAccount,
  onDeleted,
}: {
  account: AccountState;
  onDeleted: () => void;
}) {
  const { getToken } = useAuth();
  const [account, setAccount] = useState(initialAccount);
  const [ageCategory, setAgeCategory] = useState<AgeCategory | "">(initialAccount.ageCategory ?? "");
  const [pending, setPending] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState<AccountWithPassword | null>(null);

  const isStudent = account.role === "student";
  const blocked = account.status === "blocked";
  const login = account.username ?? `#${account.id}`;

  async function run(action: Action) {
    setBusy(true);
    setError(null);
    try {
      const token = (await getToken()) ?? "";
      if (action === "delete") {
        await deleteAccount(token, account.id);
        setPending(null);
        onDeleted();
        return;
      }
      if (action === "reset") {
        const updated = await resetAccountPassword(token, account.id);
        setAccount((current) => ({ ...current, status: updated.status }));
        setNewPassword(updated);
      } else {
        const updated = await setAccountBlocked(token, account.id, action === "block");
        setAccount((current) => ({ ...current, status: updated.status }));
      }
      setPending(null);
    } catch (err) {
      setError(accountErrorMessage(err, "Nie udało się wykonać operacji. Spróbuj ponownie."));
    } finally {
      setBusy(false);
    }
  }

  async function saveCategory() {
    if (!ageCategory) return;
    setSavingCategory(true);
    setCategoryError(null);
    try {
      const token = (await getToken()) ?? "";
      const updated = await updateAccountAgeCategory(token, account.id, ageCategory);
      setAccount((current) => ({ ...current, ageCategory: updated.ageCategory, status: updated.status }));
    } catch (err) {
      setCategoryError(accountErrorMessage(err, "Nie udało się zapisać kategorii. Spróbuj ponownie."));
    } finally {
      setSavingCategory(false);
    }
  }

  const person = isStudent ? "Uczeń" : "Nauczyciel";
  const dialogs: Record<Action, { title: string; body: React.ReactNode; confirm: string; busy: string; tone: "danger" | "primary" }> = {
    reset: {
      title: "Zresetować hasło?",
      body: `${person} ${login} dostanie nowe hasło jednorazowe i zostanie wylogowany(a). Obecne hasło przestanie działać.`,
      confirm: "Resetuj hasło",
      busy: "Resetowanie…",
      tone: "primary",
    },
    block: {
      title: "Zablokować konto?",
      body: `${person} ${login} nie będzie mógł (mogła) się zalogować i zostanie wylogowany(a). Postępy zostają, a konto można w każdej chwili odblokować.`,
      confirm: "Zablokuj",
      busy: "Blokowanie…",
      tone: "danger",
    },
    unblock: {
      title: "Odblokować konto?",
      body: `${person} ${login} znów będzie mógł (mogła) się zalogować.`,
      confirm: "Odblokuj",
      busy: "Odblokowywanie…",
      tone: "primary",
    },
    delete: {
      title: "Usunąć konto?",
      body: isStudent
        ? `Konto ${login} i wszystkie dane ucznia – odpowiedzi, wyniki testów i postępy – zostaną trwale usunięte. Tej operacji nie można cofnąć.`
        : `Konto nauczyciela ${login} zostanie trwale usunięte, a jego uczniowie zostaną bez przypisanego nauczyciela. Tej operacji nie można cofnąć.`,
      confirm: "Usuń konto",
      busy: "Usuwanie…",
      tone: "danger",
    },
  };
  const dialog = pending ? dialogs[pending] : null;

  return (
    <Card title="Konto">
      <div className="max-w-md">
        <dl className="flex flex-col gap-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-gray-500">Status</dt>
            <dd>
              <AccountStatusBadge status={account.status} />
            </dd>
          </div>
          {isStudent && (
            <div className="flex flex-col gap-1.5">
              <dt>
                <label htmlFor="age-category" className="text-gray-500">
                  Kategoria wiekowa
                </label>
              </dt>
              <dd className="flex gap-2">
                <select
                  id="age-category"
                  value={ageCategory}
                  onChange={(event) => setAgeCategory(event.target.value as AgeCategory)}
                  className={inputClass}
                >
                  {account.ageCategory === null && <option value="">Nie ustawiono</option>}
                  {AGE_CATEGORY_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {ageCategory && ageCategory !== account.ageCategory && (
                  <button
                    type="button"
                    onClick={saveCategory}
                    disabled={savingCategory}
                    className="shrink-0 rounded-sm bg-infiro-navy px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {savingCategory ? "Zapisywanie…" : "Zapisz"}
                  </button>
                )}
              </dd>
              {categoryError && (
                <dd className="mt-1.5">
                  <ErrorMessage message={categoryError} />
                </dd>
              )}
            </div>
          )}
        </dl>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setPending("reset")} className={SECONDARY_BUTTON}>
            Resetuj hasło
          </button>
          <button type="button" onClick={() => setPending(blocked ? "unblock" : "block")} className={SECONDARY_BUTTON}>
            {blocked ? "Odblokuj" : "Zablokuj"}
          </button>
        </div>
      </div>

      <div className="mt-5 border-t border-gray-100 pt-4">
        <button type="button" onClick={() => setPending("delete")} className={DELETE_LINK}>
          <TrashIcon />
          Usuń konto
        </button>
      </div>

      <ConfirmDialog
        open={dialog !== null}
        title={dialog?.title ?? ""}
        confirmLabel={dialog?.confirm ?? ""}
        busyLabel={dialog?.busy}
        tone={dialog?.tone}
        busy={busy}
        error={error}
        onConfirm={() => pending && run(pending)}
        onCancel={() => {
          setPending(null);
          setError(null);
        }}
      >
        {dialog?.body}
      </ConfirmDialog>

      <TemporaryPasswordDialog account={newPassword} title="Nowe hasło jednorazowe" onClose={() => setNewPassword(null)} />
    </Card>
  );
}
