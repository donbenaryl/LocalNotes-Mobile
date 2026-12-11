import { useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'nativewind';
import { Calendar, ChevronDown } from 'lucide-react-native';
import DateTimePicker, {
  useDefaultClassNames,
  useDefaultStyles,
  type CalendarDay,
} from 'react-native-ui-datepicker';
import { ClickableText } from '@/components/ui/ClickableText';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { Modal } from '@/components/ui/Modal';
import { LocalNotesButton } from '@/components/ui/LocalNotesButton';
import { formatIsoDate, formatPeriodLabel, parseIsoDateNoon } from '@/utils/dateIso';
import { cn } from '@/utils/cn';

type DatePickerBase = {
  displayValue?: string;
  maxDate?: Date;
  minDate?: Date;
  variant?: 'default' | 'compact';
  label?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  title?: string;
};

type SingleDatePickerProps = DatePickerBase & {
  mode?: 'single';
  value: string;
  onChange: (value: string) => void;
  dateFrom?: never;
  dateTo?: never;
};

type RangeDatePickerProps = DatePickerBase & {
  mode: 'range';
  dateFrom: string;
  dateTo: string;
  onChange: (range: { dateFrom: string; dateTo: string }) => void;
  value?: never;
};

export type DatePickerProps = SingleDatePickerProps | RangeDatePickerProps;

// The library's tap -> Date round trip goes through dayjs.tz / Intl, which shifts the
// tapped day back by one on iOS. Day cells render their own date string instead, and
// selection is driven from that string (always the day the user sees), never from
// the library's onChange.
const noop = () => {};

type DayCellDate = { format: (pattern: string) => string };

function DayCell({
  day,
  mode,
  draftSingle,
  draftStart,
  draftEnd,
  minIso,
  maxIso,
  onSelect,
}: {
  day: CalendarDay;
  mode: 'single' | 'range';
  draftSingle: string;
  draftStart: string;
  draftEnd: string;
  minIso?: string;
  maxIso: string;
  onSelect: (iso: string) => void;
}) {
  const iso = (day.date as unknown as DayCellDate).format('YYYY-MM-DD');
  const todayIso = formatIsoDate(new Date());
  const disabled = iso > maxIso || (minIso !== undefined && iso < minIso);

  const isRange = mode === 'range';
  const isStart = isRange ? iso === draftStart : iso === draftSingle;
  const isEnd = isRange && Boolean(draftEnd) && iso === draftEnd;
  const hasSpan = isRange && Boolean(draftStart) && Boolean(draftEnd) && draftStart !== draftEnd;
  const inMiddle = hasSpan && iso > draftStart && iso < draftEnd;
  const selected = isStart || isEnd;

  return (
    <Pressable
      onPress={() => {
        if (!disabled) onSelect(iso);
      }}
      accessibilityRole="button"
      accessibilityLabel={iso}
      accessibilityState={{ selected, disabled }}
      className="flex-1 self-stretch items-center justify-center"
    >
      {hasSpan && (inMiddle || (isStart && iso === draftStart) || isEnd) ? (
        <View
          pointerEvents="none"
          className={cn(
            'absolute h-9 bg-brand-tint dark:bg-brand-dark',
            inMiddle && 'left-0 right-0',
            !inMiddle && iso === draftStart && 'left-1/2 right-0',
            !inMiddle && iso === draftEnd && 'left-0 right-1/2',
          )}
        />
      ) : null}
      <View
        className={cn(
          'h-9 w-9 items-center justify-center rounded-full',
          selected
            ? 'bg-brand'
            : iso === todayIso
              ? 'bg-soft dark:bg-dk-card'
              : undefined,
        )}
      >
        <Text
          className={cn(
            'font-geist',
            selected
              ? 'text-white'
              : inMiddle
                ? 'text-brand-dark dark:text-brand-tint'
                : disabled || !day.isCurrentMonth
                  ? 'text-gray-400 dark:text-dk-faint opacity-50'
                  : 'text-ink dark:text-dk-text',
          )}
        >
          {day.text}
        </Text>
      </View>
    </Pressable>
  );
}

function MonthYearSelector({
  label,
  isOpen,
  onPress,
}: {
  label: string;
  isOpen: boolean;
  onPress: () => void;
}) {
  return (
    <ClickableText
      onPress={onPress}
      active={isOpen}
      accessibilityLabel={label}
      accessibilityState={{ expanded: isOpen }}
      textClassName="text-lg"
      trailing={
        <ChevronDown
          size={14}
          color={isOpen ? '#5C4A3A' : '#78716C'}
          strokeWidth={2.4}
          style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
        />
      }
    >
      {label}
    </ClickableText>
  );
}

export function DatePicker(props: DatePickerProps) {
  const {
    displayValue,
    maxDate = new Date(),
    minDate,
    variant,
    label,
    required,
    error,
    placeholder = 'Select date',
    title,
  } = props;

  const isRange = props.mode === 'range';
  const resolvedVariant = variant ?? (isRange ? 'compact' : 'default');
  const isCompact = resolvedVariant === 'compact';

  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const defaultClassNames = useDefaultClassNames();
  const defaultStyles = useDefaultStyles(colorScheme === 'dark' ? 'dark' : 'light');

  const [visible, setVisible] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [draftSingle, setDraftSingle] = useState(isRange ? '' : props.value);
  const [draftStart, setDraftStart] = useState(isRange ? props.dateFrom : '');
  const [draftEnd, setDraftEnd] = useState(isRange ? props.dateTo : '');

  const value = isRange ? undefined : props.value;
  const dateFrom = isRange ? props.dateFrom : undefined;
  const dateTo = isRange ? props.dateTo : undefined;

  // Wait for the keyboard to hide before presenting the sheet, like DropDown.
  useEffect(() => {
    if (!visible) {
      setModalVisible(false);
      return;
    }

    let cancelled = false;
    let hideListener: { remove: () => void } | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const showModal = () => {
      if (!cancelled) {
        setModalVisible(true);
      }
    };

    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
      hideListener = Keyboard.addListener('keyboardDidHide', () => {
        hideListener?.remove();
        if (timeoutId) clearTimeout(timeoutId);
        showModal();
      });
      timeoutId = setTimeout(showModal, 400);
    } else {
      showModal();
    }

    return () => {
      cancelled = true;
      hideListener?.remove();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible]);

  useEffect(() => {
    if (!modalVisible) return;
    if (isRange) {
      setDraftStart(dateFrom ?? '');
      setDraftEnd(dateTo ?? '');
    } else {
      setDraftSingle(value ?? '');
    }
  }, [modalVisible, isRange, value, dateFrom, dateTo]);

  const shownValue = isRange
    ? (displayValue ?? formatPeriodLabel(props.dateFrom, props.dateTo))
    : (displayValue ?? props.value);

  const canApply = isRange
    ? Boolean(draftStart && draftEnd)
    : Boolean(draftSingle);

  const modalTitle =
    title ??
    (isRange
      ? t('businessHome.dateRangePicker.title')
      : (label ?? t('common.datePicker.title')));

  const accessibilityLabel = isRange
    ? t('businessHome.dateRangePicker.title')
    : (label ?? modalTitle);

  const maxIso = formatIsoDate(maxDate);
  const minIso = minDate ? formatIsoDate(minDate) : undefined;

  // The library re-syncs its visible month whenever these inputs change by reference,
  // and its tz math lands on the wrong day on iOS. Keep them stable while the modal is
  // open and anchored at noon so an offset error cannot change the calendar day.
  const maxBound = useMemo(() => {
    const d = parseIsoDateNoon(maxIso) as Date;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  }, [maxIso]);
  const minBound = useMemo(() => {
    const d = parseIsoDateNoon(minIso ?? '');
    return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : undefined;
  }, [minIso]);
  const anchorDate = useMemo(() => parseIsoDateNoon(value ?? ''), [value]);
  const anchorStart = useMemo(() => parseIsoDateNoon(dateFrom ?? ''), [dateFrom]);
  const anchorEnd = useMemo(() => parseIsoDateNoon(dateTo ?? ''), [dateTo]);
  const pickerMode = isRange ? 'range' : 'single';

  function handleDayPress(iso: string) {
    if (iso > maxIso || (minIso !== undefined && iso < minIso)) return;
    if (!isRange) {
      setDraftSingle(iso);
      return;
    }
    if (!draftStart || draftEnd) {
      setDraftStart(iso);
      setDraftEnd('');
    } else if (iso < draftStart) {
      setDraftStart(iso);
    } else {
      setDraftEnd(iso);
    }
  }

  const classNames = useMemo(
    () => ({
      ...defaultClassNames,
      day_label: 'font-geist text-ink dark:text-dk-text',
      month_selector_label: 'font-geist-semibold text-lg text-ink dark:text-dk-text',
      year_selector_label: 'font-geist-semibold text-lg text-ink dark:text-dk-text',
      weekday_label: 'text-xs uppercase text-gray-500 dark:text-dk-muted',
      selected: 'bg-brand',
      selected_label: 'text-white',
      range_start: 'bg-brand',
      range_end: 'bg-brand',
      range_start_label: 'text-white',
      range_end_label: 'text-white',
      range_middle: 'bg-transparent',
      range_middle_label: 'text-brand-dark dark:text-dk-text dark:text-brand-tint',
      disabled_label: 'text-gray-400 dark:text-dk-faint opacity-50',
      outside_label: 'text-gray-400 dark:text-dk-faint',
      today: 'bg-soft dark:bg-dk-card',
      today_label: 'text-ink dark:text-dk-text',
      selected_month: 'bg-brand',
      selected_month_label: 'text-white',
      selected_year: 'bg-brand',
      selected_year_label: 'text-white',
      active_year: 'bg-soft dark:bg-dk-card',
      active_year_label: 'text-ink dark:text-dk-text',
      month_label: 'font-geist text-ink dark:text-dk-text',
      year_label: 'font-geist text-ink dark:text-dk-text',
    }),
    [defaultClassNames],
  );

  // Highlighting is drawn by DayCell from our own draft state; neutralise the
  // library's (its selection state is the one that is shifted on iOS).
  const styles = useMemo(
    () => ({
      ...defaultStyles,
      day: {},
      today: {},
      selected: {},
      disabled: {},
      outside: {},
      range_start: {},
      range_end: {},
      range_middle: {},
      range_fill: { backgroundColor: 'transparent' },
      range_fill_weekstart: { backgroundColor: 'transparent' },
      range_fill_weekend: { backgroundColor: 'transparent' },
    }),
    [defaultStyles],
  );

  const pickerComponents = useMemo(
    () => ({
      Day: (day: CalendarDay) => (
        <DayCell
          day={day}
          mode={pickerMode}
          draftSingle={draftSingle}
          draftStart={draftStart}
          draftEnd={draftEnd}
          minIso={minIso}
          maxIso={maxIso}
          onSelect={handleDayPress}
        />
      ),
      MonthSelector: ({
        text,
        isOpen,
        onPress,
      }: {
        text: string;
        isOpen: boolean;
        onPress: () => void;
      }) => (
        <MonthYearSelector label={text} isOpen={isOpen} onPress={onPress} />
      ),
      YearSelector: ({
        year,
        yearRange,
        isOpen,
        onPress,
      }: {
        year: string;
        yearRange: string;
        isOpen: boolean;
        onPress: () => void;
      }) => (
        <MonthYearSelector
          label={isOpen ? yearRange : year}
          isOpen={isOpen}
          onPress={onPress}
        />
      ),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handleDayPress closes over the same drafts listed here
    [pickerMode, draftSingle, draftStart, draftEnd, minIso, maxIso],
  );

  function close() {
    setVisible(false);
  }

  function apply() {
    if (!canApply) return;
    if (isRange) {
      props.onChange({ dateFrom: draftStart, dateTo: draftEnd });
    } else {
      props.onChange(draftSingle);
    }
    close();
  }

  const calendarHint = (
    <Text className="font-geist text-xs text-gray-500 dark:text-dk-muted mb-3">
      {t('common.datePicker.monthYearHint')}
    </Text>
  );

  return (
    <View className={isCompact ? undefined : 'w-full'}>
      {label ? <FieldLabel label={label} required={required} /> : null}

      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        className={
          isCompact
            ? cn(
                'min-h-[30px] flex-row items-center gap-1 rounded-xl border bg-paper px-3 dark:bg-dk-card cursor-pointer',
                error ? 'border-error' : 'border-gray-200 dark:border-dk-border',
              )
            : cn(
                'flex-row items-center bg-gray-50 dark:bg-dk-card border rounded-xl px-4 h-14 cursor-pointer',
                error ? 'border-error' : 'border-gray-100 dark:border-dk-border',
              )
        }
      >
        <Text
          className={
            isCompact
              ? cn(
                  'font-geist-bold text-xs',
                  shownValue
                    ? 'text-ink dark:text-dk-text'
                    : 'text-gray-400 dark:text-dk-faint',
                )
              : cn(
                  'flex-1 font-geist text-base',
                  shownValue
                    ? 'text-ink dark:text-dk-text'
                    : 'text-gray-400 dark:text-dk-faint',
                )
          }
        >
          {shownValue || placeholder}
        </Text>
        <Calendar size={isCompact ? 12 : 18} color="#78716C" strokeWidth={2} />
        {isRange ? (
          <ChevronDown size={12} color="#78716C" strokeWidth={2.4} />
        ) : null}
      </Pressable>

      {error ? (
        <Text className="text-error text-xs mt-1 font-geist">{error}</Text>
      ) : null}

      <Modal visible={modalVisible} onClose={close} title={modalTitle}>
        {calendarHint}

        {isRange ? (
          <DateTimePicker
            mode="range"
            startDate={anchorStart}
            endDate={anchorEnd}
            onChange={noop}
            minDate={minBound}
            maxDate={maxBound}
            classNames={classNames}
            styles={styles}
            components={pickerComponents}
          />
        ) : (
          <DateTimePicker
            mode="single"
            date={anchorDate}
            onChange={noop}
            minDate={minBound}
            maxDate={maxBound}
            classNames={classNames}
            styles={styles}
            components={pickerComponents}
          />
        )}

        <View className="mt-4 flex-row gap-2">
          <LocalNotesButton
            label={t('common.cancel')}
            onPress={close}
            variant="light"
            size="sm"
            className="flex-1"
          />
          <LocalNotesButton
            label={t('common.apply')}
            onPress={apply}
            variant="brand"
            size="sm"
            disabled={!canApply}
            className={cn('flex-1', !canApply && 'opacity-50')}
          />
        </View>
      </Modal>
    </View>
  );
}
