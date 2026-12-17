import { useState } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import { NoImage } from "@/components/ui/NoImage";
import {
  isSingleCover,
  toCoverSlots,
  toSplitSlots,
} from "@/utils/collectionCover";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { cn } from "@/utils/cn";

interface CollectionCoverProps {
  /** Up to 4 most recent item images; existing images fill first, leftover slots show NoImage. */
  images: readonly (string | null)[] | null | undefined;
  /**
   * `thumb` = fixed 56px square (sheet rows); `fill` = full-width square;
   * `split` = two side-by-side tiles (grid cards).
   */
  variant?: "thumb" | "fill" | "split";
  className?: string;
}

const SPLIT_ASPECT = 1.45;
const SPLIT_GAP = 4;
const OUTER_RADIUS = 10;
const INNER_RADIUS = 3;

/** Explicit pixel sizes + per-tile radii: no reliance on percent sizing or parent clipping. */
function splitTileStyle(index: number, width: number): ViewStyle {
  const left = index === 0;
  return {
    width: (width - SPLIT_GAP) / 2,
    height: width / SPLIT_ASPECT,
    overflow: "hidden",
    borderTopLeftRadius: left ? OUTER_RADIUS : INNER_RADIUS,
    borderBottomLeftRadius: left ? OUTER_RADIUS : INNER_RADIUS,
    borderTopRightRadius: left ? INNER_RADIUS : OUTER_RADIUS,
    borderBottomRightRadius: left ? INNER_RADIUS : OUTER_RADIUS,
  };
}

function Tile({
  url,
  single,
  style,
}: {
  url: string | null;
  single?: boolean;
  style?: ViewStyle;
}) {
  const resolved = resolveImageUrl(url);
  return (
    <View
      style={style}
      className={cn(
        "overflow-hidden",
        single
          ? "h-full w-full"
          : "h-1/2 w-1/2 border-[0.5px] border-page dark:border-dk-page",
        style && "h-auto w-auto border-0",
      )}
    >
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
  if (variant === "split")
    return <SplitCover images={images} className={className} />;
  const single = isSingleCover(images);
  const slots = single
    ? toCoverSlots(images).slice(0, 1)
    : toCoverSlots(images);
  return (
    <View
      className={cn(
        "flex-row flex-wrap overflow-hidden bg-gray-100 dark:bg-dk-card",
        variant === "thumb"
          ? "h-14 w-14 rounded-lg"
          : "aspect-square w-full rounded-xl",
        className,
      )}
    >
      {slots.map((url, index) => (
        <Tile key={index} url={url} single={single} />
      ))}
    </View>
  );
}

function SplitCover({
  images,
  className,
}: Pick<CollectionCoverProps, "images" | "className">) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(Math.floor(e.nativeEvent.layout.width));
  return (
    <View
      onLayout={onLayout}
      className={className}
      style={{
        width: "100%",
        aspectRatio: SPLIT_ASPECT,
        flexDirection: "row",
        gap: SPLIT_GAP,
      }}
    >
      {width > 0
        ? toSplitSlots(images).map((url, index) => (
            <Tile key={index} url={url} style={splitTileStyle(index, width)} />
          ))
        : null}
    </View>
  );
}
