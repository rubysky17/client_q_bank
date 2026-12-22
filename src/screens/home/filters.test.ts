import { bucketsWithExams, toCatalogQuery } from './filters';

describe('toCatalogQuery', () => {
  it('leaves out what is not filtered', () => {
    expect(toCatalogQuery({})).toEqual({});
  });

  it('maps a set and a bounded bucket', () => {
    expect(toCatalogQuery({ series: 'PMP Full Test', bucket: 's' })).toEqual({
      series: 'PMP Full Test',
      minQuestions: 11,
      maxQuestions: 30,
    });
  });

  it('has no upper bound for the largest bucket', () => {
    expect(toCatalogQuery({ bucket: 'xl' })).toEqual({ minQuestions: 101 });
  });
});

describe('bucketsWithExams', () => {
  it('counts exams per bucket and drops empty buckets', () => {
    const result = bucketsWithExams([
      { questionCount: 10, examCount: 10 },
      { questionCount: 30, examCount: 15 },
      { questionCount: 175, examCount: 5 },
      { questionCount: 180, examCount: 4 },
    ]);
    expect(result.map((r) => [r.bucket.id, r.examCount])).toEqual([
      ['xs', 10],
      ['s', 15],
      ['xl', 9],
    ]);
  });
});
