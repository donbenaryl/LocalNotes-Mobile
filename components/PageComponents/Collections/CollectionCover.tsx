import { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import { NoImage } from "@/components/ui/NoImage";
import {
  coverInitial,
  hasCoverImage,
  isSingleCover,
  toCoverSlots,
  toSheetCoverImages,
  splitTileLayout,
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
  /** Collection title; its first letter is shown in the `thumb`/`sheet` covers when there are no images. */
  title?: string | null;
  className?: string;
}

const SPLIT_ASPECT = 1.45;
const SPLIT_GAP = 4;
const OUTER_RADIUS = 10;
const INNER_RADIUS = 3;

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
  const source = useMemo(() => (resolved ? { uri: resolved } : null), [resolved]);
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
      {resolved && source ? (
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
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
  title,
  className,
}: CollectionCoverProps) {
  if (variant === "sheet")
    return <SheetCover images={images} title={title} className={className} />;
  if (!hasCoverImage(images))
    return variant === "thumb" ? (
      <LetterCover title={title} className={className} />
    ) : null;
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
      style={{ width: "100%", aspectRatio: SPLIT_ASPECT }}
    >
      {width > 0
        ? splitTileLayout(
            urls.length,
            width,
            SPLIT_ASPECT,
            SPLIT_GAP,
            OUTER_RADIUS,
            INNER_RADIUS,
          ).map((rect, index) => (
            <Tile
              key={index}
              url={urls[index]}
              style={{ ...rect, position: "absolute", overflow: "hidden" }}
            />
          ))
        : null}
    </View>
  );
}

function LetterCover({
  title,
  className,
}: Pick<CollectionCoverProps, "title" | "className">) {
  return (
    <View
      className={cn(
        "h-14 w-14 items-center justify-center rounded-lg bg-soft dark:bg-dk-elevated",
        className,
      )}
    >
      <Text className="font-geist-bold text-xl text-ink dark:text-dk-text">
        {coverInitial(title)}
      </Text>
    </View>
  );
}

function SheetCover({
  images,
  title,
  className,
}: Pick<CollectionCoverProps, "images" | "title" | "className">) {
  const urls = toSheetCoverImages(images);
  if (urls.length === 0) return <LetterCover title={title} className={className} />;
  return (
    <View
      className={cn(
        "h-14 w-14 flex-row flex-wrap overflow-hidden rounded-lg bg-gray-100 dark:bg-dk-card",
        className,
      )}
    >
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
