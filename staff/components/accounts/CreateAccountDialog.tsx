"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass } from "@/components/ui/FormField";
import { createAccount } from "@/lib/data";
import { AGE_CATEGORIES } from "@/lib/labels";
import type { AccountRole, AccountWithPassword, AgeCategory } from "@/lib/types";
import { USERNAME_PATTERN, USERNAME_RULES, accountErrorMessage } from "./accountErrors";

const AGE_CATEGORY_OPTIONS = Object.entries(AGE_CATEGORIES) as [AgeCategory, string][];

export function CreateAccountDialog({
  open,
  role,
  onCancel,
  onCreated,
}: {
  open: boolean;
  role: AccountRole;
  onCancel: () => void;
  onCreated: (account: AccountWithPassword) => void;
}) {
  const { getToken } = useAuth();
  const [username, setUsername] = useState("");
  const [ageCategory, setAgeCategory] = useState<AgeCategory | "">("");
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUsername("");
      setAgeCategory("");
      setFirstName("");
      setError(null);
    }
  }, [open]);

  const isStudent = role === "student";

  async function submit() {
    const login = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(login)) {
      setError(USERNAME_RULES);
      return;
    }
    if (isStudent && !ageCategory) {
      setError("Wybierz kategorię wiekową.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const token = (await getToken()) ?? "";
      const account = await createAccount(
        token,
        isStudent
          ? { role: "student", username: login, ageCategory: ageCategory as AgeCategory }
          : { role: "teacher", username: login, firstName: firstName.trim() }
      );
      onCreated(account);
    } catch (err) {
      setError(accountErrorMessage(err, "Nie udało się utworzyć konta. Spróbuj ponownie."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title={isStudent ? "Nowe konto ucznia" : "Nowe konto nauczyciela"}
      confirmLabel="Utwórz konto"
      busyLabel="Tworzenie…"
      tone="primary"
      busy={busy}
      error={error}
      onConfirm={submit}
      onCancel={onCancel}
    >
      <form
        className="mt-2 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="font-medium text-gray-900">Login</span>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={isStudent ? "np. uczen-0142" : undefined}
            className={inputClass}
          />
          <span className="text-xs text-gray-500">Małe litery, cyfry, kropka, myślnik lub podkreślnik.</span>
        </label>

        {isStudent ? (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 font-medium text-gray-900">Kategoria wiekowa</legend>
            {AGE_CATEGORY_OPTIONS.map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-gray-900">
                <input
                  type="radio"
                  name="age-category"
                  value={value}
                  checked={ageCategory === value}
                  onChange={() => setAgeCategory(value)}
                  className="accent-infiro-navy"
                />
                {label}
              </label>
            ))}
          </fieldset>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className="font-medium text-gray-900">
              Imię <span className="font-normal text-gray-500">(opcjonalnie)</span>
            </span>
            <input
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              autoComplete="off"
              className={inputClass}
            />
          </label>
        )}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </ConfirmDialog>
  );
}
