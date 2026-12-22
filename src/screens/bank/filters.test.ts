import { examLabelInSeries, examsBySeries, fromParams, toParams } from './filters';

describe('bank filters as route params', () => {
  it('round-trips and drops empty filters', () => {
    const params = toParams({ examId: 'e1', difficulty: 'EXPERT', domainId: undefined }, 4);
    expect(params).toEqual({ start: '4', examId: 'e1', difficulty: 'EXPERT' });
    expect(fromParams(params)).toEqual({
      filters: { examId: 'e1', sectionId: undefined, domainId: undefined, difficulty: 'EXPERT' },
      start: 4,
    });
  });

  it('ignores garbage', () => {
    expect(fromParams({ difficulty: 'WHAT', start: '-3' })).toEqual({
      filters: {
        examId: undefined,
        sectionId: undefined,
        domainId: undefined,
        difficulty: undefined,
      },
      start: 0,
    });
  });
});

describe('examsBySeries', () => {
  const exam = (title: string, series: string | null) => ({
    id: title,
    title,
    series,
    questionCount: 1,
    sections: [],
  });

  it('groups by set, sets in natural order, ungrouped last', () => {
    const groups = examsBySeries([
      exam('Solo', null),
      exam('Set 10 · A', 'Set 10'),
      exam('Set 2 · A', 'Set 2'),
      exam('Set 2 · B', 'Set 2'),
    ]);
    expect(groups.map((g) => [g.series, g.exams.map((e) => e.title)])).toEqual([
      ['Set 2', ['Set 2 · A', 'Set 2 · B']],
      ['Set 10', ['Set 10 · A']],
      [null, ['Solo']],
    ]);
  });
});

describe('examLabelInSeries', () => {
  it('drops the set prefix', () => {
    expect(examLabelInSeries('PMA · PMP Hall Exam 03', 'PMA · PMP Hall Exam')).toBe('03');
    expect(examLabelInSeries('PMA · PMP Domain - People', 'PMA · PMP Domain')).toBe('People');
  });

  it('keeps the title when it does not start with the set', () => {
    expect(examLabelInSeries('PMA · PMP Final Exam 2026', 'PMA · PMP Final Exam 2026')).toBe(
      'PMA · PMP Final Exam 2026',
    );
    expect(examLabelInSeries('Other', 'PMP Full Test')).toBe('Other');
    expect(examLabelInSeries('Solo', null)).toBe('Solo');
  });
});
