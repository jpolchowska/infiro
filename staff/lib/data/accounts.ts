import { apiFetch } from "@/lib/api";
import type { Account, AccountRole, AccountStatus, AccountWithPassword, AgeCategory } from "@/lib/types";

type RawAccount = {
  id: number;
  username: string | null;
  role: AccountRole;
  name: string | null;
  age_category: AgeCategory | null;
  status: AccountStatus | null;
};

type RawAccountWithPassword = RawAccount & { temporary_password: string };

export type NewAccount =
  | { role: "student"; username: string; ageCategory: AgeCategory }
  | { role: "teacher"; username: string; firstName: string };

function mapAccount(raw: RawAccount): Account {
  return {
    id: raw.id,
    username: raw.username,
    role: raw.role,
    name: raw.name,
    ageCategory: raw.age_category,
    status: raw.status,
  };
}

function mapAccountWithPassword(raw: RawAccountWithPassword): AccountWithPassword {
  return { ...mapAccount(raw), temporaryPassword: raw.temporary_password };
}

export async function createAccount(token: string, account: NewAccount): Promise<AccountWithPassword> {
  const json =
    account.role === "student"
      ? { role: "student", username: account.username, age_category: account.ageCategory }
      : { role: "teacher", username: account.username, first_name: account.firstName };
  const raw = await apiFetch<RawAccountWithPassword>("/api/admin/accounts", { token, method: "POST", json });
  return mapAccountWithPassword(raw);
}

export async function resetAccountPassword(token: string, id: number): Promise<AccountWithPassword> {
  const raw = await apiFetch<RawAccountWithPassword>(`/api/admin/accounts/${id}/reset-password`, {
    token,
    method: "POST",
  });
  return mapAccountWithPassword(raw);
}

export async function setAccountBlocked(token: string, id: number, blocked: boolean): Promise<Account> {
  const raw = await apiFetch<RawAccount>(`/api/admin/accounts/${id}/${blocked ? "block" : "unblock"}`, {
    token,
    method: "POST",
  });
  return mapAccount(raw);
}

export async function updateAccountAgeCategory(token: string, id: number, ageCategory: AgeCategory): Promise<Account> {
  const raw = await apiFetch<RawAccount>(`/api/admin/accounts/${id}`, {
    token,
    method: "PATCH",
    json: { age_category: ageCategory },
  });
  return mapAccount(raw);
}

export async function deleteAccount(token: string, id: number): Promise<void> {
  await apiFetch<void>(`/api/admin/accounts/${id}`, { token, method: "DELETE" });
}
