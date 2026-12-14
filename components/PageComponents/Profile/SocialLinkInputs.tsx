import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/ui/TextInput";
import {
  extractSocialUsername,
  formatSocialInputForDisplay,
  describeSocialInputError,
  type SocialNetwork,
  type SocialNetworkConfig,
} from "@/utils/socialLinks";

const PLACEHOLDER_COLOR = "#6B7280";

interface SocialLinkInputsProps {
  networks: readonly SocialNetworkConfig[];
  values: Partial<Record<SocialNetwork, string>>;
  onChange: (network: SocialNetwork, value: string) => void;
  editable?: boolean;
}

/** One input per network (username or URL), with inline validation. Shared by user and business forms. */
export function SocialLinkInputs({
  networks,
  values,
  onChange,
  editable = true,
}: SocialLinkInputsProps) {
  const { t } = useTranslation();

  return (
    <>
      {networks.map((network, index) => {
        const value = values[network.key] ?? "";
        const isUsername = !!network.username;
        const error = describeSocialInputError(t, network.key, value);
        return (
          <TextInput
            key={network.key}
            label={t(network.labelKey)}
            value={formatSocialInputForDisplay(network.key, value)}
            onChangeText={(next) =>
              onChange(network.key, extractSocialUsername(network.key, next))
            }
            placeholder={network.placeholder}
            placeholderTextColor={PLACEHOLDER_COLOR}
            keyboardType={isUsername ? "default" : "url"}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType={index === networks.length - 1 ? "done" : "next"}
            editable={editable}
            error={error ?? undefined}
          />
        );
      })}
    </>
  );
}
