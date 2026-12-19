import { View } from "react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { WhiteBox } from "@/components/ui/WhiteBox";
import { cn } from "@/utils/cn";
import type { HomeSkeletonVariant } from "@/utils/homePicks";

function HomeFilterSkeleton() {
  return (
    <View className="mb-4">
      <Skeleton className="mb-3.5 w-full flex-row gap-0.5 rounded-full p-1 bg-gray-200 animate-pulse dark:bg-dk-card h-8" />
    </View>
  );
}

function HomeEditorialSkeleton() {
  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between gap-3">
        <Skeleton className="h-8 w-48 rounded-lg" />
        <Skeleton className="h-8 w-28 rounded-full" />
      </View>
      <Skeleton className="mt-1.5 h-4 w-3/5 rounded-lg" />
    </View>
  );
}

function ForYouRailSkeleton() {
  return (
    <View className="mb-6">
      <View className="mb-2.5 flex-row items-center justify-between">
        <Skeleton className="h-3 w-16 rounded-lg" />
        <Skeleton className="h-3 w-14 rounded-lg" />
      </View>
      <HomeForYouCardSkeleton />
    </View>
  );
}

function HomeForYouCardSkeleton() {
  return (
    <WhiteBox className="p-0">
      <Skeleton className="h-44 w-full rounded-none" />

      <View className="px-4 pt-3">
        <View className="mb-3 flex-row items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <View className="flex-1 gap-2">
            <Skeleton className="h-3.5 w-2/5 rounded-lg" />
            <Skeleton className="h-3 w-3/5 rounded-lg" />
          </View>
        </View>

        <Skeleton className="mb-2 h-5 w-4/5 rounded-lg" />
        <Skeleton className="mb-3 h-4 w-full rounded-lg" />

        <View className="border-t border-gray-200 py-3 dark:border-dk-border">
          <View className="flex-row gap-3">
            <Skeleton className="h-12 w-12 rounded-lg" />
            <View className="flex-1 gap-2">
              <Skeleton className="h-3.5 w-1/2 rounded-lg" />
              <Skeleton className="h-3 w-full rounded-lg" />
            </View>
          </View>
        </View>
      </View>

      <View className="flex-row items-center justify-between border-t border-gray-100 px-4 py-3 dark:border-dk-line">
        <Skeleton className="h-3 w-32 rounded-lg" />
        <Skeleton className="h-3 w-16 rounded-lg" />
      </View>
    </WhiteBox>
  );
}

function PickCardSkeleton({ heroHeight }: { heroHeight: string }) {
  return (
    <View className="w-full">
      <Skeleton className={cn("w-full rounded-t-2xl rounded-b-none", heroHeight)} />
      <View className="gap-1 p-3">
        <View className="flex-row flex-wrap gap-1 border-b border-gray-200 pb-3 dark:border-dk-border">
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-5 w-10 rounded-full" />
        </View>
        <View className="flex-row items-center gap-1.5 pt-1">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-3 flex-1 rounded-lg" />
        </View>
      </View>
    </View>
  );
}

function PicksGridSkeleton() {
  return (
    <View className="mb-6">
      <Skeleton className="mb-2.5 h-3 w-24 rounded-lg" />
      <View className="flex-row gap-3">
        <View className="flex-1 gap-3">
          <PickCardSkeleton heroHeight="aspect-[16/12]" />
          <PickCardSkeleton heroHeight="h-24" />
          <PickCardSkeleton heroHeight="aspect-[16/12]" />
        </View>
        <View className="flex-1 gap-3">
          <PickCardSkeleton heroHeight="h-24" />
          <PickCardSkeleton heroHeight="aspect-[16/12]" />
          <PickCardSkeleton heroHeight="h-24" />
        </View>
      </View>
    </View>
  );
}

interface HomeTabSkeletonProps {
  variant?: HomeSkeletonVariant;
}

export function HomeTabSkeleton({ variant = "picks" }: HomeTabSkeletonProps) {
  return (
    <View>
      <HomeFilterSkeleton />
      <HomeEditorialSkeleton />
      {variant === "picks" ? <PicksGridSkeleton /> : <ForYouRailSkeleton />}
    </View>
  );
}
