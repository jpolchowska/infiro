import { apiFetch } from "./api";
import type { DocumentKind } from "./documents";
import { TaskType } from "./tasks";

export type LevelingTestStatus = "not_taken" | "up_to_date" | "due" | "overdue";

export type LevelingTestState = {
  status: LevelingTestStatus;
  dueAt: string | null;
  deadlineAt: string | null;
};

export type ActivationStatus = "done" | "required" | "renewal_required" | "missing_age_category";

export type ActivationDocument = {
  kind: DocumentKind;
  title: string;
  version: string;
  updated: boolean;
};

export type Activation = {
  status: ActivationStatus;
  statements: string[];
  documents: ActivationDocument[];
};

export type StudentMe = {
  id: number;
  username: string | null;
  role: string;
  levelingTestCompleted: boolean;
  levelingTest: LevelingTestState;
  interest: string | null;
  activation: Activation | null;
};

type RawMe = {
  id: number;
  username: string | null;
  role: string;
  leveling_test_completed: boolean;
  leveling_test: { status: LevelingTestStatus; due_at: string | null; deadline_at: string | null };
  interest: string | null;
  activation?: Activation;
};

export async function getMe(): Promise<StudentMe> {
  const raw = await apiFetch<RawMe>("/api/student/me");

  return {
    id: raw.id,
    username: raw.username,
    role: raw.role,
    levelingTestCompleted: raw.leveling_test_completed,
    levelingTest: {
      status: raw.leveling_test.status,
      dueAt: raw.leveling_test.due_at,
      deadlineAt: raw.leveling_test.deadline_at,
    },
    interest: raw.interest,
    activation: raw.activation
      ? {
          status: raw.activation.status,
          statements: raw.activation.statements,
          documents: raw.activation.documents,
        }
      : null,
  };
}

export async function completeActivation({ statements, documents }: Activation): Promise<void> {
  await apiFetch<unknown>("/api/student/activation", {
    method: "POST",
    json: {
      statements,
      documents: Object.fromEntries(documents.map((document) => [document.kind, document.version])),
    },
  });
}

export async function saveInterest(interest: string): Promise<void> {
  await apiFetch<void>("/api/student/interest", {
    method: "PATCH",
    json: { interest },
  });
}

export type CurrentSubsection = {
  subsectionId: number;
  subsectionTitle: string;
  sectionTitle: string;
  sectionIndex: number;
  solvedTasks: number;
  totalTasks: number;
};

export type RecentSection = {
  sectionId: number;
  sectionTitle: string;
  sectionIndex: number;
  solvedTasks: number;
  totalTasks: number;
};

export type LastLevelingTest = {
  completedAt: string;
  score: number;
  total: number;
};

export type DashboardStats = {
  solvedTasks: number;
  totalTasks: number;
  accuracy: number | null;
  startedSections: number;
  current: CurrentSubsection | null;
  recentSections: RecentSection[];
  lastLevelingTest: LastLevelingTest | null;
};

type RawCurrentSubsection = {
  subsection_id: number;
  subsection_title: string;
  section_title: string;
  section_index: number;
  solved_tasks: number;
  total_tasks: number;
};

type RawRecentSection = {
  section_id: number;
  section_title: string;
  section_index: number;
  solved_tasks: number;
  total_tasks: number;
};

type RawDashboardStats = {
  solved_tasks: number;
  total_tasks: number;
  accuracy: number | null;
  started_sections: number;
  current: RawCurrentSubsection | null;
  recent_sections: RawRecentSection[];
  last_leveling_test: { completed_at: string; score: number; total: number } | null;
};

export async function getStats(): Promise<DashboardStats> {
  const raw = await apiFetch<RawDashboardStats>("/api/student/stats");

  return {
    solvedTasks: raw.solved_tasks,
    totalTasks: raw.total_tasks,
    accuracy: raw.accuracy,
    startedSections: raw.started_sections,
    current: raw.current
      ? {
          subsectionId: raw.current.subsection_id,
          subsectionTitle: raw.current.subsection_title,
          sectionTitle: raw.current.section_title,
          sectionIndex: raw.current.section_index,
          solvedTasks: raw.current.solved_tasks,
          totalTasks: raw.current.total_tasks,
        }
      : null,
    recentSections: raw.recent_sections.map((s) => ({
      sectionId: s.section_id,
      sectionTitle: s.section_title,
      sectionIndex: s.section_index,
      solvedTasks: s.solved_tasks,
      totalTasks: s.total_tasks,
    })),
    lastLevelingTest: raw.last_leveling_test
      ? {
          completedAt: raw.last_leveling_test.completed_at,
          score: raw.last_leveling_test.score,
          total: raw.last_leveling_test.total,
        }
      : null,
  };
}

export type SectionSubsectionSummary = {
  id: number;
  title: string;
  description: string | null;
  solvedTasks: number;
  totalTasks: number;
};

export type SectionSummary = {
  id: number;
  title: string;
  description: string | null;
  index: number;
  subsections: SectionSubsectionSummary[];
  lastFinalTestScore: number | null;
  lastFinalTestMaxScore: number | null;
};

type RawSectionSubsection = {
  id: number;
  title: string;
  description: string | null;
  solved_tasks: number;
  total_tasks: number;
};

type RawSection = {
  id: number;
  title: string;
  description: string | null;
  index: number;
  subsections: RawSectionSubsection[];
  last_final_test_score: number | null;
  last_final_test_max_score: number | null;
};

export async function getSections(): Promise<SectionSummary[]> {
  const raw = await apiFetch<RawSection[]>("/api/student/sections");

  return raw.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    index: s.index,
    subsections: s.subsections.map((sub) => ({
      id: sub.id,
      title: sub.title,
      description: sub.description,
      solvedTasks: sub.solved_tasks,
      totalTasks: sub.total_tasks,
    })),
    lastFinalTestScore: s.last_final_test_score,
    lastFinalTestMaxScore: s.last_final_test_max_score,
  }));
}

export type SubsectionTaskStatus = "done" | "current" | "todo" | "locked";

export type SubsectionTaskSummary = {
  id: number;
  position: number;
  type: TaskType;
  difficulty: 1 | 2 | 3 | null;
  status: SubsectionTaskStatus;
};

export type SubsectionDetail = {
  id: number;
  title: string;
  description: string | null;
  sectionId: number;
  sectionTitle: string;
  sectionIndex: number;
  nextSubsectionId: number | null;
  tasks: SubsectionTaskSummary[];
};

type RawSubsectionTask = {
  id: number;
  position: number;
  type: TaskType;
  difficulty_level: number | null;
  status: SubsectionTaskStatus;
};

type RawSubsectionDetail = {
  id: number;
  title: string;
  description: string | null;
  section_id: number;
  section_title: string;
  section_index: number;
  next_subsection_id: number | null;
  tasks: RawSubsectionTask[];
};

export async function getSubsectionTasks(subsectionId: number): Promise<SubsectionDetail> {
  const raw = await apiFetch<RawSubsectionDetail>(
    `/api/student/subsections/${subsectionId}/tasks`
  );

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    sectionId: raw.section_id,
    sectionTitle: raw.section_title,
    sectionIndex: raw.section_index,
    nextSubsectionId: raw.next_subsection_id,
    tasks: raw.tasks.map((t) => ({
      id: t.id,
      position: t.position,
      type: t.type,
      difficulty: (t.difficulty_level as 1 | 2 | 3 | null) ?? null,
      status: t.status,
    })),
  };
}

type RawTestAttempt = { score: number; total: number; completed_at: string };

export async function getLevelingTestHistory(): Promise<LastLevelingTest[]> {
  const raw = await apiFetch<RawTestAttempt[]>("/api/student/leveling-test/history");
  return raw.map((attempt) => ({
    completedAt: attempt.completed_at,
    score: attempt.score,
    total: attempt.total,
  }));
}
