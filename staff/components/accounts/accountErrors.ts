import { ApiError } from "@/lib/api";

export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,49}$/;

export const USERNAME_RULES =
  "Login musi mieć od 3 do 50 znaków: małe litery, cyfry, kropkę, myślnik lub podkreślnik, bez spacji.";

export function accountErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  if (err.status === 409) return "Ten login jest już zajęty. Wybierz inny.";
  if (err.status === 400 && err.message.startsWith("Username")) return USERNAME_RULES;
  if (err.status === 502 || err.status === 503) {
    return "Nie udało się połączyć z systemem logowania. Spróbuj ponownie za chwilę.";
  }
  if (err.status === 404) return "To konto już nie istnieje. Odśwież stronę.";
  return fallback;
}
