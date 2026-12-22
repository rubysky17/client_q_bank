import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useCatalogFacets } from '@/api/catalog';
import { Button, FilterSelect, Text } from '@/components/ui';

import { bucketsWithExams, type HomeFilters, type QuestionBucketId } from './filters';

type CatalogFiltersProps = {
  filters: HomeFilters;
  onChange: (filters: HomeFilters) => void;
};

/**
 * Exam set and question-count range above the exam list, as two drop-downs side by side. Only sets
 * and ranges that have published exams are offered; hidden until the facets load.
 */
export function CatalogFilters({ filters, onChange }: CatalogFiltersProps) {
  const { t } = useTranslation();
  const { data: facets } = useCatalogFacets();
  if (!facets) return null;
  const buckets = bucketsWithExams(facets.questionCounts);

  return (
    <View className="flex-row gap-3">
      <FilterSelect
        label={t('home.filterSeries')}
        value={filters.series}
        allLabel={t('home.filterAll')}
        groups={[
          {
            options: facets.series.map((series) => ({
              value: series.name,
              label: t('home.filterCount', { label: series.name, count: series.examCount }),
            })),
          },
        ]}
        onChange={(series) => onChange({ ...filters, series })}
      />
      <FilterSelect
        label={t('home.filterLength')}
        value={filters.bucket}
        allLabel={t('home.filterAll')}
        groups={[
          {
            options: buckets.map(({ bucket, examCount }) => ({
              value: bucket.id,
              label: t('home.filterCount', {
                label: t(`home.bucket.${bucket.id}`),
                count: examCount,
              }),
            })),
          },
        ]}
        onChange={(bucket) =>
          onChange({ ...filters, bucket: bucket as QuestionBucketId | undefined })
        }
      />
    </View>
  );
}

/** Shown instead of the list when the filters leave no exam. */
export function NoMatchingExams({ onClear }: { onClear: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="items-center gap-3 py-8">
      <Text type="body-sm" color="muted" className="text-center">
        {t('home.noMatch')}
      </Text>
      <Button variant="secondary" onPress={onClear}>
        <Button.Label>{t('home.clearFilters')}</Button.Label>
      </Button>
    </View>
  );
}
