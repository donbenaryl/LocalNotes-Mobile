import { useColorScheme } from "nativewind";
import { RefreshControl, type RefreshControlProps } from "react-native";
import { brandColor } from "@/constants/colors";

/**
 * Themed RefreshControl. Must forward every prop: on Android, ScrollView/FlatList clone this
 * element and inject `style` and the scroll view as `children`; dropping them renders a blank list.
 * The spinner uses the light brand colour in dark mode so it stays visible on dark surfaces.
 */
export function AppRefreshControl(props: RefreshControlProps) {
  const { colorScheme } = useColorScheme();
  const color = brandColor(colorScheme === "dark");
  return <RefreshControl tintColor={color} colors={[color]} {...props} />;
}
