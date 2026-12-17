import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";

const ROWS = [0, 1, 2];

/** Placeholder tiles shown while the first page of collections loads. */
export function CollectionsGridSkeleton() {
  return (
    <View className="gap-4">
      {ROWS.map((row) => (
        <View key={row} className="flex-row gap-3">
          {[0, 1].map((col) => (
            <View key={col} className="flex-1 gap-2">
              <Skeleton className="aspect-square w-full rounded-2xl" />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
