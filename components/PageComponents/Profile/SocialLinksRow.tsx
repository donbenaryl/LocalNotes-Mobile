import { useMemo } from "react";
import { Linking, Pressable, View } from "react-native";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
import { SocialIcon } from "@/components/ui/SocialIcon";
import {
  getSocialNetworkConfig,
  getValidSocialLinks,
  type SocialNetwork,
} from "@/utils/socialLinks";
import { cn } from "@/utils/cn";

interface SocialLinksRowProps {
  links: Partial<Record<SocialNetwork, string | null | undefined>>;
  className?: string;
}

/** Tappable icons for the valid social links only; renders nothing when there are none. */
export function SocialLinksRow({ links, className }: SocialLinksRowProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === "dark" ? "#F7F3EC" : "#1A1714";

  const validLinks = useMemo(() => getValidSocialLinks(links), [links]);
  if (validLinks.length === 0) return null;

  return (
    <View className={cn("flex-row flex-wrap items-center gap-2", className)}>
      {validLinks.map(({ network, url }) => (
        <Pressable
          key={network}
          onPress={() => {
            Linking.openURL(url).catch(() => undefined);
          }}
          accessibilityRole="link"
          accessibilityLabel={t(getSocialNetworkConfig(network).labelKey)}
          hitSlop={4}
          className="h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-gray-100 active:opacity-70 dark:bg-dk-elevated"
        >
          <SocialIcon network={network} size={18} color={iconColor} />
        </Pressable>
      ))}
    </View>
  );
}
