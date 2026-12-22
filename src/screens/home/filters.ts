import type { CatalogFacets, CatalogQuery } from '@/api/catalog';

/** Question-count ranges offered as catalog filters (inclusive; `max: null` = no upper bound). */
export const QUESTION_BUCKETS = [
  { id: 'xs', min: 1, max: 10 },
  { id: 's', min: 11, max: 30 },
  { id: 'm', min: 31, max: 60 },
  { id: 'l', min: 61, max: 100 },
  { id: 'xl', min: 101, max: null },
] as const;

export type QuestionBucket = (typeof QUESTION_BUCKETS)[number];
export type QuestionBucketId = QuestionBucket['id'];

/** What the user picked on the home screen; undefined = "All". */
export type HomeFilters = { series?: string; bucket?: QuestionBucketId };

/** Home filters → catalog query parameters. */
export function toCatalogQuery({ series, bucket }: HomeFilters): CatalogQuery {
  const range = QUESTION_BUCKETS.find((b) => b.id === bucket);
  return {
    ...(series ? { series } : {}),
    ...(range ? { minQuestions: range.min } : {}),
    ...(range?.max ? { maxQuestions: range.max } : {}),
  };
}

/** The buckets that contain at least one published exam, with how many. */
export function bucketsWithExams(
  questionCounts: CatalogFacets['questionCounts'],
): { bucket: QuestionBucket; examCount: number }[] {
  return QUESTION_BUCKETS.flatMap((bucket) => {
    const examCount = questionCounts
      .filter(
        (c) =>
          c.questionCount >= bucket.min && (bucket.max === null || c.questionCount <= bucket.max),
      )
      .reduce((sum, c) => sum + c.examCount, 0);
    return examCount > 0 ? [{ bucket, examCount }] : [];
  });
}
