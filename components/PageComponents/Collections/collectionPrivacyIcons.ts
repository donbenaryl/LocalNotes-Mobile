import { Globe, Lock, UserCheck, Users } from "lucide-react-native";

/** Icon per `collectionPrivacyDisplay().iconKey`. */
export const PRIVACY_ICONS = {
  globe: Globe,
  users: Users,
  lock: Lock,
  "user-check": UserCheck,
} as const;
