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
  hasCoverImage,
  isSingleCover,
  toCoverSlots,
  toSheetCoverImages,
  toSplitImages,
} from "@/utils/collectionCover";
import { resolveImageUrl } from "@/utils/httpHelpers";
import { cn } from "@/utils/cn";

interface CollectionCoverProps {
  /** Up to 4 most recent item images; existing images fill first, leftover slots show NoImage. */
  images: readonly (string | null)[] | null | undefined;
  /**
   * `thumb` = fixed 56px square (sheet rows); `fill` = full-width square;
   * `split` = two side-by-side tiles (grid cards); `sheet` = 56px save-sheet thumb
   * (1, 2 or 4 images; NoImage when empty).
   */
  variant?: "thumb" | "fill" | "split" | "sheet";
  className?: string;
}

const SPLIT_ASPECT = 1.45;
const SPLIT_GAP = 4;
const OUTER_RADIUS = 10;
const INNER_RADIUS = 3;

/** Explicit pixel sizes + per-tile radii: no reliance on percent sizing or parent clipping. */
function splitTileStyle(
  index: number,
  width: number,
  count: number,
): ViewStyle {
  const height = width / SPLIT_ASPECT;
  if (count === 1) {
    return {
      width,
      height,
      overflow: "hidden",
      borderRadius: OUTER_RADIUS,
    };
  }
  const left = index === 0;
  return {
    width: (width - SPLIT_GAP) / 2,
    height,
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
  half,
  style,
}: {
  url: string | null;
  single?: boolean;
  half?: boolean;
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
          : half
            ? "h-full w-1/2 border-[0.5px] border-page dark:border-dk-page"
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
  if (variant === "sheet") return <SheetCover images={images} className={className} />;
  if (!hasCoverImage(images)) return null;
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
  const urls = toSplitImages(images);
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
        ? urls.map((url, index) => (
            <Tile
              key={index}
              url={url}
              style={splitTileStyle(index, width, urls.length)}
            />
          ))
        : null}
    </View>
  );
}

function SheetCover({
  images,
  className,
}: Pick<CollectionCoverProps, "images" | "className">) {
  const urls = toSheetCoverImages(images);
  return (
    <View
      className={cn(
        "h-14 w-14 flex-row flex-wrap overflow-hidden rounded-lg bg-gray-100 dark:bg-dk-card",
        className,
      )}
    >
      {urls.length === 0 ? <Tile url={null} single /> : null}
      {urls.map((url, index) => (
        <Tile
          key={index}
          url={url}
          single={urls.length === 1}
          half={urls.length === 2}
        />
      ))}
    </View>
  );
}
