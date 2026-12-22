import type { Difficulty } from '@/api/attempts';
import { DifficultySchema } from '@/api/attempts';
import type { BankFacets, BankFilters } from '@/api/question-bank';

/** Route params of the practice screen: the bank filters plus where to start. */
export type PracticeParams = BankFilters & { start?: string };

/** Filters → route params (strings only, empty ones left out). */
export function toParams(filters: BankFilters, start = 0): Record<string, string> {
  const params: Record<string, string> = { start: String(start) };
  for (const [key, value] of Object.entries(filters)) {
    if (value) params[key] = value;
  }
  return params;
}

/** Route params → filters; unknown difficulties are ignored. */
export function fromParams(params: Record<string, string | string[] | undefined>): {
  filters: BankFilters;
  start: number;
} {
  const one = (key: string) => {
    const value = params[key];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  };
  const difficulty = DifficultySchema.safeParse(one('difficulty'));
  return {
    filters: {
      series: one('series'),
      examId: one('examId'),
      sectionId: one('sectionId'),
      domainId: one('domainId'),
      difficulty: difficulty.success ? (difficulty.data as Difficulty) : undefined,
    },
    start: Math.max(0, Number(one('start') ?? 0) || 0),
  };
}

type FacetExam = BankFacets['exams'][number];

/** Exams grouped by set, sets in natural order; exams without a set come last under `null`. */
export function examsBySeries(exams: FacetExam[]): { series: string | null; exams: FacetExam[] }[] {
  const groups = new Map<string | null, FacetExam[]>();
  for (const exam of exams) {
    groups.set(exam.series, [...(groups.get(exam.series) ?? []), exam]);
  }
  return [...groups]
    .map(([series, list]) => ({ series, exams: list }))
    .sort((a, b) =>
      a.series === null
        ? 1
        : b.series === null
          ? -1
          : a.series.localeCompare(b.series, 'en', { numeric: true }),
    );
}

/**
 * Short chip label of an exam inside its set: "PMA · PMP Hall Exam 03" in "PMA · PMP Hall Exam" → "03",
 * "PMA · PMP Domain - People" → "People". The full title when it does not start with the set.
 */
export function examLabelInSeries(title: string, series: string | null): string {
  if (!series || !title.startsWith(series)) return title;
  const rest = title
    .slice(series.length)
    .replace(/^[\s\-–·:]+/, '')
    .trim();
  return rest || title;
}
