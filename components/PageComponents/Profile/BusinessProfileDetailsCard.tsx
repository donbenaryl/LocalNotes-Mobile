import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { useBusinessTypes } from "@/hooks/useBusinessTypes";
import type { ProfileDetails } from "@/http/business-api/types";

const COLLAPSE_LINES = 3;
const LONG_VALUE_CHARS = 140;

interface BusinessProfileDetailsCardProps {
  businessType?: string;
  details?: ProfileDetails;
}

function humanizeKey(key: string): string {
  const spaced = key.replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const isLong = value.length > LONG_VALUE_CHARS;
  return (
    <View className="py-3">
      <Text className="font-geist-semibold text-[11px] uppercase tracking-wide text-gray-400 dark:text-dk-faint">
        {label}
      </Text>
      <Text
        className="mt-0.5 font-geist text-[13.5px] leading-[1.4] text-ink dark:text-dk-text"
        numberOfLines={expanded || !isLong ? undefined : COLLAPSE_LINES}
      >
        {value}
      </Text>
      {isLong ? (
        <Pressable
          onPress={() => setExpanded((v) => !v)}
          accessibilityRole="button"
          hitSlop={6}
          className="mt-0.5 self-start active:opacity-70"
        >
          <Text className="font-geist-bold text-[13px] text-ink dark:text-dk-text">
            {expanded ? t("profile.about.detailLess") : t("profile.about.detailMore")}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function BusinessProfileDetailsCard({
  businessType,
  details,
}: BusinessProfileDetailsCardProps) {
  const { t } = useTranslation();
  const { data: types } = useBusinessTypes();

  const rows = useMemo(() => {
    const answers = Object.entries(details ?? {}).filter(
      ([, value]) => typeof value === "string" && value.trim().length > 0,
    );
    if (answers.length === 0) return [];
    const requirements =
      types?.find(
        (type) => type.name.toLowerCase() === (businessType ?? "").toLowerCase(),
      )?.requirements ?? [];
    const order = new Map(requirements.map((r, i) => [r.key, i]));
    return answers
      .map(([key, value]) => ({
        key,
        label: requirements.find((r) => r.key === key)?.label ?? humanizeKey(key),
        value: value.trim(),
      }))
      .sort((a, b) => (order.get(a.key) ?? 999) - (order.get(b.key) ?? 999));
  }, [details, types, businessType]);

  if (rows.length === 0) return null;

  return (
    <WhiteBox>
      <Text className="font-geist-bold text-[10.5px] uppercase tracking-[0.14em] text-gray-400 dark:text-dk-faint">
        {t("profile.about.details")}
      </Text>
      {rows.map((row) => (
        <DetailRow key={row.key} label={row.label} value={row.value} />
      ))}
    </WhiteBox>
  );
}
