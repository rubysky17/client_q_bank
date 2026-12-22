import { useBottomSheetScrollableCreator } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { Select, Text } from 'heroui-native';
import { View } from 'react-native';

/** Value of the "All" item (Select values are strings). */
const ALL = '__all__';

export type FilterOption = { value: string; label: string };
/** Options under an optional heading (e.g. exams by set). */
export type FilterOptionGroup = { label?: string; options: FilterOption[] };

type FilterSelectProps = {
  label: string;
  /** undefined = "All". */
  value: string | undefined;
  allLabel: string;
  groups: FilterOptionGroup[];
  onChange: (value: string | undefined) => void;
  isDisabled?: boolean;
};

type Row =
  | { kind: 'heading'; key: string; label: string }
  | { kind: 'option'; key: string; option: FilterOption };

/**
 * A labelled drop-down filter opening a bottom sheet: "All" first, then the options (grouped when
 * given headings). The list scrolls inside the sheet, so long lists (every exam) stay usable.
 */
export function FilterSelect({
  label,
  value,
  allLabel,
  groups,
  onChange,
  isDisabled,
}: FilterSelectProps) {
  const all: FilterOption = { value: ALL, label: allLabel };
  const options = groups.flatMap((group) => group.options);
  const selected = options.find((option) => option.value === value) ?? all;
  const rows: Row[] = [
    { kind: 'option', key: ALL, option: all },
    ...groups.flatMap((group, index): Row[] => [
      ...(group.label ? [{ kind: 'heading' as const, key: `h${index}`, label: group.label }] : []),
      ...group.options.map((option) => ({ kind: 'option' as const, key: option.value, option })),
    ]),
  ];

  return (
    <View className={isDisabled ? 'flex-1 gap-1.5 opacity-50' : 'flex-1 gap-1.5'}>
      <Text type="body-xs" weight="semibold" color="muted" className="uppercase">
        {label}
      </Text>
      <Select
        presentation="bottom-sheet"
        value={selected}
        isDisabled={isDisabled}
        onValueChange={(option) => {
          if (option) onChange(option.value === ALL ? undefined : option.value);
        }}
      >
        <Select.Trigger className="h-11 gap-2 rounded-2xl border border-border bg-surface px-3">
          <Select.Value placeholder={allLabel} numberOfLines={1} className="flex-1" />
          <Select.TriggerIndicator />
        </Select.Trigger>
        <Select.Portal>
          <Select.Overlay />
          {/* Fixed height + no dynamic sizing, so the list scrolls inside the sheet. */}
          <Select.Content
            presentation="bottom-sheet"
            snapPoints={['60%']}
            enableOverDrag={false}
            enableDynamicSizing={false}
            contentContainerClassName="h-full"
          >
            <Select.ListLabel className="pb-2">{label}</Select.ListLabel>
            <OptionList rows={rows} />
          </Select.Content>
        </Select.Portal>
      </Select>
    </View>
  );
}

function OptionList({ rows }: { rows: Row[] }) {
  const renderScrollComponent = useBottomSheetScrollableCreator();
  return (
    <FlashList
      data={rows}
      keyExtractor={(row) => row.key}
      getItemType={(row) => row.kind}
      renderScrollComponent={renderScrollComponent}
      renderItem={({ item }) =>
        item.kind === 'heading' ? (
          <Heading label={item.label} />
        ) : (
          <Option value={item.option.value} label={item.option.label} />
        )
      }
    />
  );
}

function Heading({ label }: { label: string }) {
  return (
    <Text type="body-xs" weight="semibold" color="muted" className="px-1 pt-4 pb-1 uppercase">
      {label}
    </Text>
  );
}

// List item: primitive props only. Selection state comes from the Select itself.
function Option({ value, label }: FilterOption) {
  return (
    <Select.Item value={value} label={label}>
      <Select.ItemLabel className="flex-1" />
      <Select.ItemIndicator />
    </Select.Item>
  );
}
