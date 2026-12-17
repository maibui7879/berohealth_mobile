import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Button, Card, colors } from '../../../components';
import { localDate } from '../hooks/useSchedule';
import { fromDate, monthDays, weekOf, weekdays } from '../plan-display';

type CalendarProps = {
  selectedDate: string;
  today: string;
  onSelectDate: (date: string) => void;
  minDate?: string;
};

function DayCell({
  date,
  selectedDate,
  today,
  label,
  disabled,
  onPress,
}: {
  date: string;
  selectedDate: string;
  today: string;
  label?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const selected = date === selectedDate;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chọn ngày ${date}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`flex-1 min-w-0 min-h-ui-minTouchTarget items-center gap-ui-xs ${
        disabled ? 'opacity-35' : ''
      }`}
    >
      <View
        className={`min-w-[32px] ${
          label ? 'min-h-ui-minTouchTarget gap-ui-xs py-ui-xs' : 'min-h-[36px]'
        } border rounded-ui-sm items-center justify-center px-ui-xs ${
          selected
            ? 'bg-brand-primary border-brand-primary'
            : date === today
            ? 'border-brand-primary'
            : 'border-transparent'
        }`}
      >
        {label ? (
          <Text
            className={`text-ui-labelSm ${
              selected ? 'text-brand-onPrimary' : 'text-brand-mutedText'
            }`}
          >
            {label}
          </Text>
        ) : null}
        <Text
          className={`text-ui-labelSm ${
            selected
              ? 'text-brand-onPrimary font-bold'
              : 'text-brand-text font-normal'
          }`}
        >
          {fromDate(date).getDate()}
        </Text>
      </View>
    </Pressable>
  );
}

export function PlanMonthPicker({
  selectedDate,
  today,
  onSelectDate,
  minDate,
}: CalendarProps) {
  const [visibleDate, setVisibleDate] = useState(selectedDate);
  const month = fromDate(visibleDate);
  const dates = useMemo(() => monthDays(visibleDate), [visibleDate]);
  const moveMonth = (offset: number) =>
    setVisibleDate(
      localDate(new Date(month.getFullYear(), month.getMonth() + offset, 1)),
    );
  return (
    <View className="gap-ui-sm">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tháng trước"
          onPress={() => moveMonth(-1)}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronLeft size={18} color={colors.text} />
        </Pressable>
        <Text className="text-ui-titleMd text-brand-text">
          Tháng {month.getMonth() + 1}, {month.getFullYear()}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tháng sau"
          onPress={() => moveMonth(1)}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronRight size={18} color={colors.text} />
        </Pressable>
      </View>
      <View className="flex-row">
        {weekdays.map(day => (
          <Text
            key={day}
            className="flex-1 text-center text-ui-labelSm text-brand-mutedText"
          >
            {day}
          </Text>
        ))}
      </View>
      <View>
        {Array.from({ length: 6 }, (_, weekIndex) => (
          <View key={weekIndex} className="flex-row">
            {dates.slice(weekIndex * 7, weekIndex * 7 + 7).map(date => (
              <DayCell
                key={date}
                date={date}
                selectedDate={selectedDate}
                today={today}
                disabled={!!minDate && date < minDate}
                onPress={() => onSelectDate(date)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

export function PlanCalendar({
  selectedDate,
  today,
  onSelectDate,
}: CalendarProps) {
  const [weekDate, setWeekDate] = useState(selectedDate);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setWeekDate(selectedDate);
  }, [selectedDate]);
  const month = fromDate(weekDate);
  const dates = useMemo(() => weekOf(weekDate), [weekDate]);
  const select = (date: string) => {
    setWeekDate(date);
    onSelectDate(date);
    setOpen(false);
  };
  // The arrows browse weeks without changing the selected day's data.
  const moveWeek = (offset: number) => {
    const next = fromDate(weekDate);
    next.setDate(next.getDate() + offset * 7);
    setWeekDate(localDate(next));
  };
  return (
    <>
      <Card padding="small">
        <View className="flex-row items-center gap-ui-xs">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tuần trước"
            onPress={() => moveWeek(-1)}
            className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
          >
            <ChevronLeft size={17} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chọn ngày trong tháng"
            onPress={() => setOpen(true)}
            className="flex-1 min-h-ui-minTouchTarget items-center justify-center"
          >
            <Text className="text-ui-bodyMd font-semibold text-brand-text">
              Tháng {month.getMonth() + 1}, {month.getFullYear()}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tuần sau"
            onPress={() => moveWeek(1)}
            className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
          >
            <ChevronRight size={17} color={colors.text} />
          </Pressable>
          <Button
            size="small"
            variant="secondary"
            onPress={() => select(localDate())}
          >
            Hôm nay
          </Button>
        </View>
        <View className="flex-row mt-ui-xs">
          {dates.map((date, index) => (
            <DayCell
              key={date}
              date={date}
              selectedDate={selectedDate}
              today={today}
              label={weekdays[index]}
              onPress={() => select(date)}
            />
          ))}
        </View>
      </Card>
      {open ? (
        <Card className="gap-ui-sm">
          <PlanMonthPicker
            key={weekDate}
            selectedDate={weekDate}
            today={today}
            onSelectDate={select}
          />
          <Button size="small" variant="text" onPress={() => setOpen(false)}>
            Đóng lịch
          </Button>
        </Card>
      ) : null}
    </>
  );
}
