import type {
  AccountStatus,
  ActivationStatus,
  AgeCategory,
  ConfirmedBy,
  DocumentKind,
  LevelingTestStatus,
  TaskDifficulty,
  TaskType,
} from "./types";

export type Tone = "easy" | "mid" | "hard" | "neutral";

const TASK_TYPES: Record<TaskType, string> = {
  single_choice: "Zamknięte",
  short_answer: "Otwarte",
  memory: "Memory",
};

const THEMES: Record<string, string> = {
  default: "Bez motywu",
  sport: "Sport",
  gry: "Gry",
  lego: "Klocki",
  zwierzeta: "Zwierzęta",
  rysowanie: "Rysowanie i sztuka",
  muzyka: "Muzyka i taniec",
  jedzenie: "Jedzenie i gotowanie",
};

const LEVELING_TEST_STATUSES: Record<
  LevelingTestStatus,
  { label: string; variant: Tone }
> = {
  not_taken: { label: "Nierozwiązany", variant: "neutral" },
  up_to_date: { label: "Aktualny", variant: "easy" },
  due: { label: "Do zrobienia", variant: "mid" },
  overdue: { label: "Zaległy", variant: "hard" },
};

const ACCOUNT_STATUSES: Record<AccountStatus, { label: string; variant: Tone }> = {
  pending_first_login: { label: "Czeka na pierwsze logowanie", variant: "neutral" },
  pending_consents: { label: "Czeka na akceptację dokumentów", variant: "mid" },
  active: { label: "Aktywne", variant: "easy" },
  blocked: { label: "Zablokowane", variant: "hard" },
};

const ACTIVATION_STATUSES: Record<ActivationStatus, { label: string; variant: Tone }> = {
  done: { label: "Zaakceptowane", variant: "easy" },
  required: { label: "Do akceptacji", variant: "mid" },
  renewal_required: { label: "Do ponownej akceptacji", variant: "mid" },
  missing_age_category: { label: "Brak kategorii wiekowej", variant: "neutral" },
};

const DOCUMENTS: Record<DocumentKind, string> = {
  terms: "Regulamin",
  privacy: "Polityka prywatności",
};

const CONFIRMED_BY: Record<ConfirmedBy, string> = {
  parent: "Rodzic lub opiekun",
  student: "Uczeń",
};

const CONFIRMATION_METHODS: Record<string, string> = {
  in_app_checkboxes: "Zaznaczenie zgód w aplikacji",
};

export const AGE_CATEGORIES: Record<AgeCategory, string> = {
  under_16: "Poniżej 16 lat",
  "16_plus": "16 lat i więcej",
};

export function accountStatusLabel(status: AccountStatus | null) {
  return status === null ? { label: "Brak danych", variant: "neutral" as Tone } : ACCOUNT_STATUSES[status];
}

export function activationStatusLabel(status: ActivationStatus) {
  return ACTIVATION_STATUSES[status];
}

export function documentLabel(kind: DocumentKind): string {
  return DOCUMENTS[kind];
}

export function confirmedByLabel(confirmedBy: ConfirmedBy): string {
  return CONFIRMED_BY[confirmedBy];
}

export function confirmationMethodLabel(method: string): string {
  return CONFIRMATION_METHODS[method] ?? method;
}

export function ageCategoryLabel(category: AgeCategory | null): string {
  return category === null ? "nie ustawiono" : AGE_CATEGORIES[category];
}

export function taskTypeLabel(type: TaskType): string {
  return TASK_TYPES[type];
}

export function themeLabel(theme: string | null): string {
  if (theme === null) return "—";
  return THEMES[theme] ?? theme;
}

export function levelingTestStatusLabel(status: LevelingTestStatus) {
  return LEVELING_TEST_STATUSES[status];
}

type DifficultyLabel = { label: string; variant: Tone };

const DIFFICULTIES: Record<TaskDifficulty, DifficultyLabel> = {
  1: { label: "Łatwy", variant: "easy" },
  2: { label: "Średni", variant: "mid" },
  3: { label: "Trudny", variant: "hard" },
};

export function difficultyLabel(level: TaskDifficulty | null): DifficultyLabel {
  return level === null ? { label: "—", variant: "neutral" } : DIFFICULTIES[level];
}

export function accuracyTone(accuracy: number | null): Tone {
  if (accuracy === null) return "neutral";
  if (accuracy >= 70) return "easy";
  if (accuracy >= 40) return "mid";
  return "hard";
}
