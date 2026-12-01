import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/ui/TextInput";
import {
  validateSocialUrl,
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

/** One URL input per network, with inline validation. Shared by user and business forms. */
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
        const invalid = !validateSocialUrl(network.key, value);
        return (
          <TextInput
            key={network.key}
            label={t(network.labelKey)}
            value={value}
            onChangeText={(next) => onChange(network.key, next)}
            placeholder={network.placeholder}
            placeholderTextColor={PLACEHOLDER_COLOR}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType={index === networks.length - 1 ? "done" : "next"}
            editable={editable}
            error={invalid ? t(network.errorKey) : undefined}
          />
        );
      })}
    </>
  );
}
