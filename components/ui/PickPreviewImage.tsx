import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { NoImage } from "@/components/ui/NoImage";
import { cn } from "@/utils/cn";
import { resolveImageUrl } from "@/utils/httpHelpers";

type PickPreviewImageSize = "sm" | "md";

interface PickPreviewImageProps {
  imageUrl: string | null;
  index: number;
  personalityColor?: Record<string, number> | null;
  /** `sm` = 36px (default); `md` ≈ 56px for search follow rows. */
  size?: PickPreviewImageSize;
}

const SIZE_CLASS: Record<PickPreviewImageSize, string> = {
  sm: "h-9 w-9 rounded-lg",
  md: "h-14 w-14 rounded-xl",
};

export function PickPreviewImage({
  imageUrl,
  index: _index,
  personalityColor,
  size = "sm",
}: PickPreviewImageProps) {
  const resolvedUrl = resolveImageUrl(imageUrl);

  return (
    <View
      className={cn(
        "relative shrink-0 overflow-hidden bg-gray-100 dark:bg-dk-card",
        SIZE_CLASS[size],
      )}
    >
      {resolvedUrl ? (
        <Image
          source={{ uri: resolvedUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="disk"
          recyclingKey={resolvedUrl}
          transition={0}
        />
      ) : (
        <NoImage
          personalityColor={personalityColor}
          size={size === "md" ? "md" : "xs"}
          appearance="flat"
          outerClassName="h-full w-full !bg-card !rounded-0"
          innerClassName="bg-card dark:bg-gray-100 rounded-0!"
        />
      )}
    </View>
  );
}
