import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";

// Staggered heights echo the masonry layout.
const COLUMNS = [
  ["aspect-square", "aspect-[4/5]", "aspect-square"],
  ["aspect-[4/5]", "aspect-square", "aspect-[4/5]"],
];

/** Placeholder tiles shown while the first page of collections loads. */
export function CollectionsGridSkeleton() {
  return (
    <View className="flex-row gap-3">
      {COLUMNS.map((tiles, col) => (
        <View key={col} className="min-w-0 flex-1 gap-3">
          {tiles.map((aspect, row) => (
            <View key={row} className="gap-2">
              <Skeleton className={`${aspect} w-full rounded-2xl`} />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
