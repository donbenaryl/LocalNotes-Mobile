import { Image, Pressable, View } from "react-native";
import { Play } from "lucide-react-native";
import { useTranslation } from "react-i18next";

interface PickVideoSlideProps {
  thumbnailUri: string;
  onPress: () => void;
}

/** Poster only. Playback happens in the fullscreen gallery after tap, so no video bytes load here. */
export function PickVideoSlide({ thumbnailUri, onPress }: PickVideoSlideProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t("profile.picks.playVideo")}
      className="h-full w-full cursor-pointer"
    >
      <Image source={{ uri: thumbnailUri }} className="h-full w-full" resizeMode="cover" />
      <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-black/55">
          <Play size={26} color="#FFF" fill="#FFF" />
        </View>
      </View>
    </Pressable>
  );
}
