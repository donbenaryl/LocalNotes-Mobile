import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { SocialLinkInputs } from "@/components/PageComponents/Profile/SocialLinkInputs";
import { SOCIAL_NETWORKS, type SocialNetwork, type SocialValues } from "@/utils/socialLinks";

export type EditProfileSocialValues = SocialValues;

interface EditProfileSocialFieldsProps {
  values: EditProfileSocialValues;
  onChange: (key: SocialNetwork, value: string) => void;
  editable: boolean;
}

export function EditProfileSocialFields({
  values,
  onChange,
  editable,
}: EditProfileSocialFieldsProps) {
  const { t } = useTranslation();

  return (
    <View className="px-6 gap-4 py-4">
      <Text className="font-geist text-sm text-gray-500 dark:text-dk-muted">
        {t("editProfile.social.helper")}
      </Text>
      <SocialLinkInputs
        networks={SOCIAL_NETWORKS}
        values={values}
        onChange={onChange}
        editable={editable}
      />
    </View>
  );
}
