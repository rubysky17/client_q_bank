import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Difficulty } from '@/api/attempts';
import {
  type BankFacets,
  type BankFilters,
  useBankFacets,
  useBankQuestions,
} from '@/api/question-bank';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCSSVariable } from 'uniwind';

import {
  EmptyView,
  ErrorView,
  FilterSelect,
  GradientGlow,
  GradientView,
  LoadingView,
  PressableFeedback,
  Spinner,
  Text,
  toneFor,
  useTabScrollInsets,
} from '@/components/ui';

import { BankRow } from './bank-row';
import { examLabelInSeries, examsBySeries, toParams } from './filters';

/** Every published question, filterable by exam, section, domain and difficulty. */
export function BankScreen() {
  const { t } = useTranslation();
  const { push } = useRouter();
  const { contentInsetAdjustmentBehavior, paddingTop } = useTabScrollInsets();
  const [filters, setFilters] = useState<BankFilters>({});
  const { data: facets, error: facetsError, refetch: refetchFacets } = useBankFacets();
  const { data, error, isPending, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useBankQuestions(filters);

  const practice = (start: number) =>
    push({ pathname: '/practice', params: toParams(filters, start) });

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  };

  if (!facets) {
    return facetsError ? (
      <ErrorView error={facetsError} onRetry={refetchFacets} />
    ) : (
      <LoadingView />
    );
  }

  const header = (
    <View className="gap-4 pb-4">
      <View>
        <Text type="h2">{t('bank.title')}</Text>
        <Text type="body-sm" color="muted">
          {t('bank.subtitle')}
        </Text>
      </View>
      <PracticeCard
        count={data?.total ?? null}
        onPress={data && data.total > 0 ? () => practice(0) : undefined}
      />
      <FilterBar facets={facets} filters={filters} onChange={setFilters} />
    </View>
  );

  return (
    <FlashList
      data={data?.items ?? []}
      keyExtractor={(question) => question.id}
      renderItem={({ item, index }) => (
        <BankRow
          index={index}
          tone={toneFor(item.domain?.id ?? item.examTitle)}
          label={`${item.examTitle} · ${item.sectionTitle} · ${t('question.number', {
            n: item.sourceNumber ?? item.order,
          })}`}
          preview={item.content}
          domain={item.domain?.name ?? null}
          difficultyLabel={t(`difficulty.${item.difficulty}`)}
          hasCaseStudy={item.caseStudy !== null}
          hasMedia={item.media.some((media) => media.placement === 'CONTENT')}
          onPress={practice}
        />
      )}
      ItemSeparatorComponent={Gap}
      ListHeaderComponent={header}
      ListEmptyComponent={
        isPending ? (
          <Spinner className="my-6 self-center" />
        ) : error ? (
          <ErrorView error={error} onRetry={refetch} />
        ) : (
          <EmptyView message={t('bank.empty')} />
        )
      }
      ListFooterComponent={isFetchingNextPage ? <Spinner className="my-6 self-center" /> : null}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
      contentContainerStyle={{
        paddingTop,
        paddingHorizontal: 16,
        paddingBottom: 24,
      }}
    />
  );
}

type FilterBarProps = {
  facets: BankFacets;
  filters: BankFilters;
  onChange: (filters: BankFilters) => void;
};

function FilterBar({ facets, filters, onChange }: FilterBarProps) {
  const { t } = useTranslation();
  const groups = examsBySeries(facets.exams);
  const exam = facets.exams.find((e) => e.id === filters.examId);
  // With a set picked, the exam list shows only its exams (short labels); otherwise every exam by set.
  const examGroups = groups
    .filter((g) => !filters.series || g.series === filters.series)
    .map((g) => ({
      label: filters.series ? undefined : (g.series ?? t('bank.otherExams')),
      options: g.exams.map((e) => ({
        value: e.id,
        label: filters.series ? examLabelInSeries(e.title, g.series) : e.title,
      })),
    }));

  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <FilterSelect
          label={t('bank.filterSeries')}
          value={filters.series}
          allLabel={t('bank.all')}
          groups={[
            {
              options: groups.flatMap((g) =>
                g.series === null ? [] : [{ value: g.series, label: g.series }],
              ),
            },
          ]}
          // Sections belong to one exam: changing the set or the exam resets them.
          onChange={(series) =>
            onChange({ ...filters, series, examId: undefined, sectionId: undefined })
          }
        />
        <FilterSelect
          label={t('bank.filterExam')}
          value={filters.examId}
          allLabel={t('bank.all')}
          groups={examGroups}
          onChange={(examId) => {
            const picked = facets.exams.find((e) => e.id === examId);
            onChange({
              ...filters,
              // Picking an exam selects its set too, so the list narrows to its neighbours.
              series: picked ? (picked.series ?? undefined) : filters.series,
              examId,
              sectionId: undefined,
            });
          }}
        />
      </View>
      <View className="flex-row gap-3">
        {exam && exam.sections.length > 1 ? (
          <FilterSelect
            label={t('bank.filterSection')}
            value={filters.sectionId}
            allLabel={t('bank.all')}
            groups={[{ options: exam.sections.map((s) => ({ value: s.id, label: s.title })) }]}
            onChange={(sectionId) => onChange({ ...filters, sectionId })}
          />
        ) : null}
        <FilterSelect
          label={t('bank.filterDomain')}
          value={filters.domainId}
          allLabel={t('bank.all')}
          groups={[{ options: facets.domains.map((d) => ({ value: d.id, label: d.name })) }]}
          onChange={(domainId) => onChange({ ...filters, domainId })}
        />
        <FilterSelect
          label={t('bank.filterDifficulty')}
          value={filters.difficulty}
          allLabel={t('bank.all')}
          groups={[
            {
              options: facets.difficulties.map((d) => ({
                value: d.difficulty,
                label: t(`difficulty.${d.difficulty}`),
              })),
            },
          ]}
          onChange={(difficulty) =>
            onChange({ ...filters, difficulty: difficulty as Difficulty | undefined })
          }
        />
      </View>
    </View>
  );
}

function Gap() {
  return <View className="h-3" />;
}

type PracticeCardProps = {
  /** Questions matching the filters; null while loading. */
  count: number | null;
  /** Undefined when there is nothing to practice. */
  onPress?: () => void;
};

/** Gradient call to action: practice the filtered questions with explanations. */
function PracticeCard({ count, onPress }: PracticeCardProps) {
  const { t } = useTranslation();
  const [onBrand, brandEnd] = useCSSVariable(['--color-on-brand', '--color-brand-end']);

  return (
    <GradientView className="gap-3 rounded-3xl p-5">
      <GradientGlow className="-top-16 -right-10 size-44" />
      <View className="flex-row items-center gap-1 self-start rounded-full bg-on-brand-subtle px-2 py-1">
        <Ionicons
          name="sparkles"
          size={12}
          color={typeof onBrand === 'string' ? onBrand : undefined}
        />
        <Text type="body-xs" weight="semibold" className="text-on-brand">
          {t('bank.eyebrow')}
        </Text>
      </View>
      <Text type="h4" className="text-on-brand">
        {count === null ? ' ' : t('bank.count', { count })}
      </Text>
      <Text type="body-sm" className="text-on-brand-muted">
        {t('bank.cardHint')}
      </Text>
      {onPress ? (
        <PressableFeedback
          onPress={onPress}
          accessibilityRole="button"
          className="h-11 flex-row items-center gap-2 self-start rounded-full bg-on-brand px-5"
        >
          <Ionicons
            name="play"
            size={16}
            color={typeof brandEnd === 'string' ? brandEnd : undefined}
          />
          <Text weight="medium" className="text-brand-end">
            {t('bank.practice')}
          </Text>
        </PressableFeedback>
      ) : null}
    </GradientView>
  );
}
