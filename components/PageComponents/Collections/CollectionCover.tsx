import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { NoImage } from "@/components/ui/NoImage";
import { toCoverSlots } from "@/utils/collectionCover";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { cn } from "@/utils/cn";

interface CollectionCoverProps {
  /** Up to 4 most recent item images; `null`/missing entries show NoImage. */
  images: readonly (string | null)[] | null | undefined;
  /** `thumb` = fixed 56px square (sheet rows); `fill` = full-width square (grid cards). */
  variant?: "thumb" | "fill";
  className?: string;
}

function Tile({ url }: { url: string | null }) {
  const resolved = resolveImageUrl(url);
  return (
    <View className="h-1/2 w-1/2 overflow-hidden border-[0.5px] border-page dark:border-dk-page">
      {resolved ? (
        <Image
          source={{ uri: resolved }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="disk"
          recyclingKey={resolved}
          transition={0}
        />
      ) : (
        <NoImage size="full" appearance="flat" />
      )}
    </View>
  );
}

/** 2x2 mosaic of the most recently added items' images (0 to 4). */
export function CollectionCover({
  images,
  variant = "fill",
  className,
}: CollectionCoverProps) {
  const slots = toCoverSlots(images);
  return (
    <View
      className={cn(
        "flex-row flex-wrap overflow-hidden bg-gray-100 dark:bg-dk-card",
        variant === "thumb" ? "h-14 w-14 rounded-xl" : "aspect-square w-full rounded-2xl",
        className,
      )}
    >
      {slots.map((url, index) => (
        <Tile key={index} url={url} />
      ))}
    </View>
  );
}
