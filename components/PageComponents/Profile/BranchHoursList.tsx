import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";
import type { OpeningHours } from "@/http/business-api/types";
import { formatTimeLabel } from "@/utils/openingHours";
import {
  groupOpeningHours,
  hasAnyOpeningHours,
  weekdayKeyForDate,
} from "@/utils/openingHoursSummary";

interface BranchHoursListProps {
  hours?: OpeningHours;
}

export function BranchHoursList({ hours }: BranchHoursListProps) {
  const { t } = useTranslation();
  if (!hasAnyOpeningHours(hours)) return null;

  const today = weekdayKeyForDate(new Date());
  const groups = groupOpeningHours(hours);

  const dayLabel = (key: string) =>
    t(`editProfile.business.weekdays.${key}`);

  return (
    <View className="mt-4">
      <Text className="font-geist-bold text-[10.5px] uppercase tracking-[0.14em] text-gray-400 dark:text-dk-faint">
        {t("profile.about.hours")}
      </Text>
      <View className="mt-2 gap-1.5">
        {groups.map((group) => {
          const first = dayLabel(group.days[0]);
          const last = dayLabel(group.days[group.days.length - 1]);
          const label = group.days.length > 1 ? `${first} - ${last}` : first;
          const isToday = group.days.includes(today);
          return (
            <View
              key={group.days[0]}
              className="flex-row items-center justify-between gap-3"
            >
              <Text
                className={cn(
                  "font-geist text-[13.5px] text-gray-500 dark:text-dk-muted",
                  isToday && "font-geist-bold text-ink dark:text-dk-text",
                )}
              >
                {label}
              </Text>
              <Text
                className={cn(
                  "font-geist text-[13.5px] text-gray-500 dark:text-dk-muted",
                  isToday && "font-geist-bold text-ink dark:text-dk-text",
                )}
              >
                {group.open && group.close
                  ? `${formatTimeLabel(group.open)} - ${formatTimeLabel(group.close)}`
                  : t("profile.about.closed")}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
