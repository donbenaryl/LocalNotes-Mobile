import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ChevronDown, ChevronUp, Search } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";
import { BranchHoursList } from "@/components/PageComponents/Profile/BranchHoursList";
import { BranchLocationCard } from "@/components/PageComponents/Profile/BranchLocationCard";
import { WhiteBox } from "@/components/ui/WhiteBox";
import type { BusinessBranchDAO } from "@/http/business-api/types";
import { ICON_COLOR_DARK, ICON_COLOR_LIGHT } from "@/constants/colors";
import { formatDistanceMiles, getDistanceInMiles } from "@/utils/geo";
import { formatCity } from "@/utils/location";
import { isOpenNow } from "@/utils/openingHoursSummary";
import { cn } from "@/utils/cn";

const COLLAPSED_COUNT = 5;
const SEARCH_THRESHOLD = 10;

interface UserCoordinates {
  latitude: number;
  longitude: number;
}

interface BusinessBranchesSectionProps {
  branches: BusinessBranchDAO[];
  businessName: string;
  logoUri: string | null;
  userCoordinates: UserCoordinates | null;
}

interface BranchEntry {
  branch: BusinessBranchDAO;
  miles: number | null;
}

function OpenBadge({ open }: { open: boolean | null }) {
  const { t } = useTranslation();
  if (open === null) return null;
  return (
    <Text
      className={cn(
        "font-geist-semibold text-[11.5px]",
        open ? "text-green-600 dark:text-green-400" : "text-gray-400 dark:text-dk-faint",
      )}
    >
      {open ? t("profile.about.openNow") : t("profile.about.closed")}
    </Text>
  );
}

export function BusinessBranchesSection({
  branches,
  businessName,
  logoUri,
  userCoordinates,
}: BusinessBranchesSectionProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? ICON_COLOR_DARK : ICON_COLOR_LIGHT;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");

  const entries = useMemo<BranchEntry[]>(() => {
    const list = branches.map((branch) => {
      const { latitude, longitude } = branch.location ?? {};
      const hasCoords =
        userCoordinates != null &&
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        !(latitude === 0 && longitude === 0);
      return {
        branch,
        miles: hasCoords
          ? getDistanceInMiles(userCoordinates, { latitude, longitude })
          : null,
      };
    });
    if (userCoordinates) {
      list.sort((a, b) => (a.miles ?? Infinity) - (b.miles ?? Infinity));
    }
    return list;
  }, [branches, userCoordinates]);

  if (branches.length === 0) return null;

  if (branches.length === 1) {
    return (
      <BranchLocationCard
        branch={branches[0]}
        businessName={businessName}
        logoUri={logoUri}
        userCoordinates={userCoordinates}
      />
    );
  }

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? entries.filter(({ branch }) =>
        [branch.name, branch.location?.city, branch.location?.region, branch.location?.street_address]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle),
      )
    : entries;
  const canCollapse = !needle && filtered.length > COLLAPSED_COUNT;
  const visible = canCollapse && !showAll ? filtered.slice(0, COLLAPSED_COUNT) : filtered;

  return (
    <WhiteBox>
      <Text className="font-geist-bold text-[10.5px] uppercase tracking-[0.14em] text-gray-400 dark:text-dk-faint">
        {t("profile.about.locationsCount", { count: branches.length })}
      </Text>

      {branches.length > SEARCH_THRESHOLD ? (
        <View className="mt-3 flex-row items-center gap-2 rounded-xl bg-soft px-3 dark:bg-dk-elevated">
          <Search size={15} color={iconColor} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("profile.about.searchLocations")}
            placeholderTextColor="#9EA4AF"
            autoCorrect={false}
            className="min-h-[40px] flex-1 font-geist text-[14px] text-ink dark:text-dk-text"
          />
        </View>
      ) : null}

      {visible.length === 0 ? (
        <Text className="mt-3 font-geist text-[13.5px] text-gray-500 dark:text-dk-muted">
          {t("profile.about.noLocationMatches")}
        </Text>
      ) : (
        <View className="mt-1">
          {visible.map(({ branch, miles }, index) => {
            const expanded = expandedId === branch.id;
            const place = formatCity(branch.location);
            const subtitle = [place, miles != null ? `${formatDistanceMiles(miles)} mi` : null]
              .filter(Boolean)
              .join(" · ");
            return (
              <View
                key={branch.id}
                className={cn(
                  index > 0 && "border-t border-gray-100 dark:border-dk-line",
                )}
              >
                <Pressable
                  onPress={() => setExpandedId(expanded ? null : branch.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  className="flex-row items-center gap-3 py-3 active:opacity-70"
                >
                  <View className="min-w-0 flex-1">
                    <Text
                      className="font-geist-bold text-[15px] text-ink dark:text-dk-text"
                      numberOfLines={1}
                    >
                      {branch.name || place}
                    </Text>
                    {subtitle ? (
                      <Text
                        className="mt-0.5 font-geist text-[13px] text-gray-500 dark:text-dk-muted"
                        numberOfLines={1}
                      >
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                  <OpenBadge open={isOpenNow(branch.opening_hours)} />
                  {expanded ? (
                    <ChevronUp size={18} color={iconColor} />
                  ) : (
                    <ChevronDown size={18} color={iconColor} />
                  )}
                </Pressable>
                {expanded ? (
                  <View className="pb-4">
                    <BranchLocationCard
                      embedded
                      branch={branch}
                      businessName={businessName}
                      logoUri={logoUri}
                      userCoordinates={userCoordinates}
                    />
                    <BranchHoursList hours={branch.opening_hours} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {canCollapse ? (
        <Pressable
          onPress={() => setShowAll((v) => !v)}
          accessibilityRole="button"
          className="mt-2 min-h-[44px] items-center justify-center rounded-full border border-gray-200 active:opacity-70 dark:border-dk-line"
        >
          <Text className="font-geist-bold text-sm text-ink dark:text-dk-text">
            {showAll
              ? t("profile.about.showFewerLocations")
              : t("profile.about.showAllLocations", { count: filtered.length })}
          </Text>
        </Pressable>
      ) : null}
    </WhiteBox>
  );
}
