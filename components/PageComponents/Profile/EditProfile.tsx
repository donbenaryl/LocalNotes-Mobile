import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Pressable, Text, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Building, ChevronDown } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { PageHeader } from "@/components/ui/PageHeader";
import { LocalNotesButton } from "@/components/ui/LocalNotesButton";
import { BottomWrapper } from "@/components/ui/BottomWrapper";
import { KeyboardAwareScrollView } from "@/components/ui/KeyboardAwareScrollView";
import { PageLoader } from "@/components/ui/PageLoader";
import { DropDown } from "@/components/ui/DropDown";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { HomeLocationFormModal } from "@/components/PageComponents/Profile/HomeLocationFormModal";
import { AddBranchModal } from "@/components/PageComponents/Profile/AddBranchModal";
import { OwnedBusinessPickerModal } from "@/components/PageComponents/Profile/OwnedBusinessPickerModal";
import {
  BusinessProfileFields,
  type BusinessProfileFormValues,
} from "@/components/PageComponents/Profile/BusinessProfileFields";
import { EditProfileHub } from "@/components/PageComponents/Profile/EditProfileHub";
import { PhoneVerificationModal } from "@/components/PhoneVerification/PhoneVerificationModal";
import { maskPhone } from "@/utils/phone";
import {
  EditProfilePersonalFields,
  type EditProfilePersonalValues,
} from "@/components/PageComponents/Profile/EditProfilePersonalFields";
import {
  EditProfileSocialFields,
  type EditProfileSocialValues,
} from "@/components/PageComponents/Profile/EditProfileSocialFields";
import { useToastStore } from "@/stores/useToastStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useBusinessStore } from "@/stores/useBusinessStore";
import accountService from "@/http/account-api/account.services";
import businessService from "@/http/business-api/business.service";
import { getPersonalityGradientColors } from "@/utils/personalityRing";
import { isBusinessAccountType } from "@/utils/businessAccount";
import { normalizeOpeningHours } from "@/utils/openingHours";
import type {
  profileItemDAO,
  updateAccountDTO,
} from "@/http/account-api/types";
import type { Location as GeoLocation } from "@/http/list-api/types";
import type {
  BusinessItemDAO,
  BusinessLocation,
  OpeningHours,
  ProfileDetails,
} from "@/http/business-api/types";
import {
  isUsernameBlocking,
  type UsernameAvailabilityStatus,
} from "@/hooks/useUsernameAvailability";
import { useBusinessTypes } from "@/hooks/useBusinessTypes";
import { useUpdateBranch } from "@/hooks/useUpdateBranch";
import { useOpenBusinessInsightsOnWeb } from "@/hooks/useOpenBusinessInsightsOnWeb";
import { useAiTextAssist } from "@/hooks/useAiTextAssist";
import { useAiCredits } from "@/hooks/useAiCredits";
import { useSuggestBusinessDescription } from "@/hooks/useSuggestBusinessDescription";
import { findBusinessType } from "@/utils/businessTypes";
import { businessHasInsights } from "@/utils/insightsMembership";
import { getBusinessMediaLimits } from "@/constants/businessMediaLimits";
import {
  DISPLAY_SOCIAL_NETWORKS,
  EMPTY_BUSINESS_SOCIAL_VALUES,
  EMPTY_SOCIAL_VALUES,
  SOCIAL_NETWORKS,
  getSocialNetworkConfig,
  isSocialInputDirty,
  resolveSocialUrlToSave,
  socialUrlToInput,
  describeSocialInputError,
  type BusinessSocialValues,
  type DisplaySocialNetwork,
  type SocialNetwork,
} from "@/utils/socialLinks";
import { withViewOrigin } from "@/utils/viewTracking";
import { formatCity } from "@/utils/location";

const BIO_MAX_LENGTH = 160;
const EDIT_PROFILE_FOOTER_OFFSET = 120;

type EditorView = "hub" | "personal" | "social" | "business";
type EditorSection = Exclude<EditorView, "hub">;

const EMPTY_BUSINESS_FORM: BusinessProfileFormValues = {
  businessName: "",
  businessType: "",
  businessBio: "",
  contactEmail: "",
  phoneNumber: "",
  businessWebsite: "",
  socialLinks: EMPTY_BUSINESS_SOCIAL_VALUES,
  logoUrl: null,
  logoFiles: [],
  logoDeleted: false,
  existingMedia: [],
  removedMediaIds: [],
  newGalleryFiles: [],
  newDocuments: [],
  branches: [],
};

const EMPTY_PERSONAL: EditProfilePersonalValues = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  username: "",
  bio: "",
};

const EMPTY_SOCIAL: EditProfileSocialValues = EMPTY_SOCIAL_VALUES;

type ProfileSocialField =
  | "url_instagram"
  | "url_tiktok"
  | "url_x"
  | "url_youtube"
  | "url_facebook"
  | "url_linkedin";

const PROFILE_SOCIAL_FIELDS: Record<SocialNetwork, ProfileSocialField> = {
  instagram: "url_instagram",
  tiktok: "url_tiktok",
  x: "url_x",
  youtube: "url_youtube",
  facebook: "url_facebook",
  linkedin: "url_linkedin",
};

function socialLinksFromBusiness(info: BusinessItemDAO): BusinessSocialValues {
  const values = { ...EMPTY_BUSINESS_SOCIAL_VALUES };
  for (const { key } of DISPLAY_SOCIAL_NETWORKS) {
    values[key] = socialUrlToInput(key, info.social_links?.[key]);
  }
  return values;
}

function personalFromProfile(profile: profileItemDAO): EditProfilePersonalValues {
  return {
    firstName: profile.first_name ?? "",
    lastName: profile.last_name ?? "",
    dateOfBirth: profile.date_of_birth ?? "",
    username: profile.username ?? "",
    bio: profile.bio ?? "",
  };
}

function socialFromProfile(profile: profileItemDAO): EditProfileSocialValues {
  const values = { ...EMPTY_SOCIAL_VALUES };
  for (const { key } of SOCIAL_NETWORKS) {
    const raw = profile[PROFILE_SOCIAL_FIELDS[key]];
    values[key] = socialUrlToInput(key, typeof raw === "string" ? raw : "");
  }
  return values;
}

export default function EditProfile() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);
  const refreshBusinessInfo = useBusinessStore((s) => s.refreshBusinessInfo);
  const storeBusinessId = useBusinessStore((s) => s.businessId);
  const ownedBusinesses = useBusinessStore((s) => s.ownedBusinesses);
  const loadOwnedBusinesses = useBusinessStore((s) => s.loadOwnedBusinesses);
  const selectBusiness = useBusinessStore((s) => s.selectBusiness);
  const isFetchingOwned = useBusinessStore((s) => s.isFetchingOwned);
  const ownedError = useBusinessStore((s) => s.ownedError);
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const addBranchIconColor = colorScheme === "dark" ? "#F7F3EC" : "#1A1714";
  const authAccountType = useAuthStore((s) => s.accountType);
  const openInsightsOnWeb = useOpenBusinessInsightsOnWeb();

  const {
    data: profile,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await accountService.fetchUser();
      return res.data?.data ?? null;
    },
  });

  const accountType = profile?.account_type ?? authAccountType ?? undefined;
  const isBusiness = isBusinessAccountType(accountType);

  useEffect(() => {
    if (!isBusiness) return;
    void loadOwnedBusinesses();
  }, [isBusiness, loadOwnedBusinesses]);

  const {
    data: businessInfo,
    isPending: isBusinessPending,
    isError: isBusinessError,
  } = useQuery({
    queryKey: ["business-info", storeBusinessId || "primary"],
    queryFn: async () => {
      const res = await businessService.getBusinessInfo();
      if (res.error || !res.data?.data) {
        throw new Error(res.error?.message ?? t("editProfile.business.loadFailed"));
      }
      return res.data.data;
    },
    enabled: isBusiness,
  });

  const { data: businessTypes = [] } = useBusinessTypes({ enabled: isBusiness });

  const businessTypeOptions = useMemo(
    () => businessTypes.map((item) => ({ value: item.name, label: item.name })),
    [businessTypes],
  );

  const [view, setView] = useState<EditorView>("hub");
  const [personal, setPersonal] =
    useState<EditProfilePersonalValues>(EMPTY_PERSONAL);
  const [social, setSocial] = useState<EditProfileSocialValues>(EMPTY_SOCIAL);
  const [usernameStatus, setUsernameStatus] =
    useState<UsernameAvailabilityStatus>("idle");
  const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
  const [isPhoneModalVisible, setIsPhoneModalVisible] = useState(false);

  const [businessForm, setBusinessForm] =
    useState<BusinessProfileFormValues>(EMPTY_BUSINESS_FORM);
  const [profileDetails, setProfileDetails] = useState<ProfileDetails>({});

  // Same AI draft (and monthly cap) as "Generate description" on Business Home.
  const suggestBio = useSuggestBusinessDescription();
  const { data: aiCredits } = useAiCredits();
  const bioAi = useAiTextAssist({
    value: businessForm.businessBio,
    onChange: (next) => setBusinessForm((form) => ({ ...form, businessBio: next })),
    request: async () => (await suggestBio.mutateAsync()).description,
    remaining: aiCredits?.suggest_description?.remaining ?? null,
  });
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [addBranchVisible, setAddBranchVisible] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [pendingDeleteBranchId, setPendingDeleteBranchId] = useState<
    string | null
  >(null);
  const [seededBusinessId, setSeededBusinessId] = useState<string | null>(null);
  const [businessPickerVisible, setBusinessPickerVisible] = useState(false);
  const [isSwitchingBusiness, setIsSwitchingBusiness] = useState(false);

  const handleUsernameStatusChange = useCallback(
    (status: UsernameAvailabilityStatus) => {
      setUsernameStatus(status);
    },
    [],
  );

  const updatePersonal = useCallback(
    <K extends keyof EditProfilePersonalValues>(
      key: K,
      value: EditProfilePersonalValues[K],
    ) => {
      setPersonal((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const updateSocial = useCallback(
    (key: SocialNetwork, value: string) => {
      setSocial((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  useEffect(() => {
    if (!profile) return;
    setPersonal(personalFromProfile(profile));
    setSocial(socialFromProfile(profile));
  }, [profile]);

  function mapBranchesFromApi(info: BusinessItemDAO) {
    return (info.branches ?? []).map((branch) => ({
      id: branch.id,
      name: branch.name,
      location: branch.location,
      openingHours: normalizeOpeningHours(branch.opening_hours),
    }));
  }

  function seedBusinessForm(info: BusinessItemDAO) {
    setBusinessForm({
      businessName: info.name ?? "",
      businessType: info.business_type ?? "",
      businessBio: info.bio ?? "",
      contactEmail: info.contact_email ?? "",
      phoneNumber: info.phone_number ?? "",
      businessWebsite: info.website ?? "",
      socialLinks: socialLinksFromBusiness(info),
      logoUrl: info.logo || null,
      logoFiles: [],
      logoDeleted: false,
      existingMedia: [...(info.media ?? [])],
      removedMediaIds: [],
      newGalleryFiles: [],
      newDocuments: [],
      branches: mapBranchesFromApi(info),
    });
    setProfileDetails({ ...(info.profile_details ?? {}) });
    setSeededBusinessId(info.id);
  }

  useEffect(() => {
    if (!businessInfo) return;
    if (seededBusinessId === businessInfo.id) return;
    seedBusinessForm(businessInfo);
  }, [businessInfo, seededBusinessId]);

  const isPersonalDirty =
    personal.firstName.trim() !== (profile?.first_name ?? "").trim() ||
    personal.lastName.trim() !== (profile?.last_name ?? "").trim() ||
    personal.dateOfBirth.trim() !== (profile?.date_of_birth ?? "").trim() ||
    personal.username.trim().toLowerCase() !==
      (profile?.username ?? "").trim().toLowerCase() ||
    personal.bio.trim() !== (profile?.bio ?? "").trim();

  const isSocialDirty = profile
    ? SOCIAL_NETWORKS.some(({ key }) => {
        const saved = profile[PROFILE_SOCIAL_FIELDS[key]];
        return isSocialInputDirty(
          key,
          social[key],
          typeof saved === "string" ? saved : "",
        );
      })
    : false;

  const isBusinessSocialDirty =
    !!businessInfo &&
    DISPLAY_SOCIAL_NETWORKS.some(({ key }) => {
      const k = key as DisplaySocialNetwork;
      return isSocialInputDirty(
        key,
        businessForm.socialLinks?.[k] ?? "",
        businessInfo.social_links?.[k],
      );
    });

  const typeRequirements = useMemo(
    () => findBusinessType(businessTypes, businessForm.businessType)?.requirements ?? [],
    [businessTypes, businessForm.businessType],
  );

  const mediaLimits = useMemo(
    () =>
      getBusinessMediaLimits(
        businessHasInsights(
          ownedBusinesses,
          businessInfo?.id ?? storeBusinessId,
        ),
      ),
    [ownedBusinesses, businessInfo?.id, storeBusinessId],
  );

  const isProfileDetailsDirty =
    !!businessInfo &&
    typeRequirements.some(
      ({ key }) =>
        (profileDetails[key] ?? "").trim() !==
        (businessInfo.profile_details?.[key] ?? "").trim(),
    );

  const isBusinessDirty =
    isBusiness &&
    !!businessInfo &&
    (isProfileDetailsDirty ||
      isBusinessSocialDirty ||
      businessForm.businessName.trim() !== (businessInfo.name ?? "").trim() ||
      businessForm.businessType.trim() !==
        (businessInfo.business_type ?? "").trim() ||
      businessForm.businessBio.trim() !== (businessInfo.bio ?? "").trim() ||
      businessForm.contactEmail.trim() !==
        (businessInfo.contact_email ?? "").trim() ||
      businessForm.phoneNumber.trim() !==
        (businessInfo.phone_number ?? "").trim() ||
      businessForm.businessWebsite.trim() !==
        (businessInfo.website ?? "").trim() ||
      businessForm.logoFiles.length > 0 ||
      businessForm.logoDeleted ||
      businessForm.removedMediaIds.length > 0 ||
      businessForm.newGalleryFiles.length > 0 ||
      businessForm.newDocuments.length > 0);

  const isViewDirty =
    view === "personal"
      ? isPersonalDirty
      : view === "social"
        ? isSocialDirty
        : view === "business"
          ? isBusinessDirty
          : false;

  const bioOverLimit = personal.bio.length > BIO_MAX_LENGTH;
  const usernameBlocking = isUsernameBlocking(usernameStatus);
  const canSwitchBusiness = ownedBusinesses.length > 1;
  const activeBusinessId = businessInfo?.id ?? storeBusinessId;

  const discardViewChanges = useCallback(() => {
    if (view === "personal" && profile) {
      setPersonal(personalFromProfile(profile));
    } else if (view === "social" && profile) {
      setSocial(socialFromProfile(profile));
    } else if (view === "business" && businessInfo) {
      seedBusinessForm(businessInfo);
    }
    setView("hub");
  }, [view, profile, businessInfo]);

  const handleBack = useCallback(() => {
    if (view === "hub") {
      router.back();
      return;
    }
    if (!isViewDirty) {
      setView("hub");
      return;
    }
    Alert.alert(
      t("editProfile.discardTitle"),
      t("editProfile.discardMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("editProfile.discardConfirm"),
          style: "destructive",
          onPress: discardViewChanges,
        },
      ],
    );
  }, [view, isViewDirty, router, t, discardViewChanges]);

  useEffect(() => {
    if (view === "hub") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [view, handleBack]);

  const switchToBusiness = useCallback(
    async (businessId: string) => {
      if (!businessId || businessId === activeBusinessId) {
        setBusinessPickerVisible(false);
        return;
      }
      setIsSwitchingBusiness(true);
      try {
        const result = await selectBusiness(businessId);
        if (!result.ok) {
          showToast({
            type: "error",
            message: result.message ?? t("editProfile.business.switchFailed"),
          });
          return;
        }
        const info = useBusinessStore.getState().businessInfo;
        if (info) {
          queryClient.setQueryData(["business-info", info.id], info);
          seedBusinessForm(info);
        } else {
          setSeededBusinessId(null);
          await queryClient.invalidateQueries({ queryKey: ["business-info"] });
        }
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        setBusinessPickerVisible(false);
      } finally {
        setIsSwitchingBusiness(false);
      }
    },
    [activeBusinessId, queryClient, selectBusiness, showToast, t],
  );

  const requestSwitchBusiness = useCallback(
    (businessId: string) => {
      if (businessId === activeBusinessId) {
        setBusinessPickerVisible(false);
        return;
      }
      if (!isBusinessDirty) {
        void switchToBusiness(businessId);
        return;
      }
      Alert.alert(
        t("editProfile.business.discardSwitchTitle"),
        t("editProfile.business.discardSwitchMessage"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("editProfile.business.discardSwitchConfirm"),
            style: "destructive",
            onPress: () => void switchToBusiness(businessId),
          },
        ],
      );
    },
    [activeBusinessId, isBusinessDirty, switchToBusiness, t],
  );

  async function savePersonal() {
    const username = personal.username.trim().toLowerCase();
    if (!username) throw new Error(t("editProfile.validation.usernameRequired"));
    if (usernameBlocking) {
      throw new Error(t("editProfile.validation.usernameUnavailable"));
    }
    if (bioOverLimit) {
      throw new Error(
        t("editProfile.validation.bioTooLong", { max: BIO_MAX_LENGTH }),
      );
    }

    const dobVal = personal.dateOfBirth.trim();
    if (dobVal) {
      const dobDate = new Date(dobVal);
      if (Number.isNaN(dobDate.getTime()) || dobDate >= new Date()) {
        throw new Error(t("validation.dateOfBirthPast"));
      }
    }

    const dto: updateAccountDTO = {
      first_name: personal.firstName.trim() || "",
      last_name: personal.lastName.trim() || "",
      // Keep API `name` in sync with username now that display name is gone.
      name: username,
      username,
      date_of_birth: dobVal || null,
      bio: personal.bio.trim(),
    };
    const res = await accountService.updateAccount(dto);
    if (res.error) {
      throw new Error(res.error.message ?? t("editProfile.saveFailed"));
    }
  }

  async function saveSocial() {
    const dto: updateAccountDTO = {};
    for (const { key } of SOCIAL_NETWORKS) {
      const raw = social[key].trim();
      const socialError = describeSocialInputError(t, key, raw);
      if (socialError) throw new Error(socialError);
      const saved = profile?.[PROFILE_SOCIAL_FIELDS[key]];
      const url = resolveSocialUrlToSave(
        key,
        raw,
        typeof saved === "string" ? saved : "",
      );
      dto[PROFILE_SOCIAL_FIELDS[key]] = url || null;
    }

    const res = await accountService.updateAccount(dto);
    if (res.error) {
      throw new Error(res.error.message ?? t("editProfile.saveFailed"));
    }
  }

  async function saveBusiness() {
    if (!businessForm.businessName.trim()) {
      throw new Error(t("editProfile.business.nameRequired"));
    }
    if (!businessForm.contactEmail.trim()) {
      throw new Error(t("editProfile.business.emailRequired"));
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessForm.contactEmail.trim())) {
      throw new Error(t("editProfile.business.emailInvalid"));
    }
    if (!businessForm.phoneNumber.trim()) {
      throw new Error(t("editProfile.business.phoneRequired"));
    }
    const websiteVal = businessForm.businessWebsite.trim();
    if (websiteVal && !/^https?:\/\/.+/i.test(websiteVal)) {
      throw new Error(t("editProfile.business.websiteInvalid"));
    }

    const socialLinks: Partial<Record<DisplaySocialNetwork, string>> = {};
    for (const { key } of DISPLAY_SOCIAL_NETWORKS) {
      const k = key as DisplaySocialNetwork;
      const raw = (businessForm.socialLinks?.[k] ?? "").trim();
      if (!raw) continue;
      const socialError = describeSocialInputError(t, key, raw);
      if (socialError) throw new Error(socialError);
      socialLinks[k] = resolveSocialUrlToSave(
        key,
        raw,
        businessInfo?.social_links?.[k],
      );
    }

    if (businessForm.logoDeleted && !businessForm.logoFiles[0]) {
      const deleteRes = await businessService.deleteLogo();
      if (deleteRes.error) {
        throw new Error(
          deleteRes.error.message ?? t("editProfile.business.saveFailed"),
        );
      }
    } else if (businessForm.logoFiles[0]) {
      const uploadRes = await businessService.uploadLogo(
        businessForm.logoFiles[0].file,
      );
      if (uploadRes.error) {
        throw new Error(
          uploadRes.error.message ?? t("editProfile.business.saveFailed"),
        );
      }
      // Uploaded: drop it from the form so a retry after a later failure doesn't re-send it
      // (and doesn't trip the logoDeleted branch above).
      setBusinessForm((prev) => ({ ...prev, logoFiles: [], logoDeleted: false }));
    }

    for (const mediaId of businessForm.removedMediaIds) {
      const deleteRes = await businessService.deleteBusinessMedia(mediaId);
      if (deleteRes.error) {
        throw new Error(
          deleteRes.error.message ?? t("editProfile.business.saveFailed"),
        );
      }
    }

    // Gallery photos and PDFs: keep going past a failure so one bad file doesn't block the rest,
    // remove each success from the form (no duplicates on retry), then report what failed.
    let failedUploads = 0;
    let lastUploadError: string | undefined;

    for (const item of businessForm.newGalleryFiles) {
      const uploadRes = await businessService.uploadBusinessMedia(item.file);
      if (uploadRes.error) {
        failedUploads += 1;
        lastUploadError = uploadRes.error.message;
        continue;
      }
      setBusinessForm((prev) => ({
        ...prev,
        newGalleryFiles: prev.newGalleryFiles.filter((f) => f.uri !== item.uri),
      }));
    }

    for (const doc of businessForm.newDocuments) {
      const uploadRes = await businessService.uploadBusinessMedia(
        doc.file,
        doc.title,
      );
      if (uploadRes.error) {
        failedUploads += 1;
        lastUploadError = uploadRes.error.message;
        continue;
      }
      setBusinessForm((prev) => ({
        ...prev,
        newDocuments: prev.newDocuments.filter((d) => d.uri !== doc.uri),
      }));
    }

    if (failedUploads > 0) {
      throw new Error(
        t("editProfile.business.uploadsFailed", {
          count: failedUploads,
          reason: lastUploadError ?? t("editProfile.business.saveFailed"),
        }),
      );
    }

    const updateRes = await businessService.updateBusiness({
      name: businessForm.businessName.trim(),
      business_type: businessForm.businessType.trim(),
      bio: businessForm.businessBio.trim(),
      contact_email: businessForm.contactEmail.trim(),
      phone_number: businessForm.phoneNumber.trim(),
      website: websiteVal,
      social_links: socialLinks,
      ...(typeRequirements.length > 0 && {
        profile_details: Object.fromEntries(
          typeRequirements.map(({ key }) => [key, (profileDetails[key] ?? "").trim()]),
        ),
      }),
    });
    if (updateRes.error) {
      throw new Error(
        updateRes.error.message ?? t("editProfile.business.saveFailed"),
      );
    }
  }

  const { mutate: saveSection, isPending: isSaving } = useMutation({
    mutationFn: async (section: EditorSection) => {
      if (section === "personal") return savePersonal();
      if (section === "social") return saveSocial();
      return saveBusiness();
    },
    onSuccess: async (_data, section) => {
      if (section === "business") {
        await queryClient.invalidateQueries({ queryKey: ["business-info"] });
        await refreshBusinessInfo();
        setSeededBusinessId(null);
      } else {
        await queryClient.invalidateQueries({ queryKey: ["profile"] });
      }
      showToast({ type: "success", message: t("editProfile.saved") });
      setView("hub");
    },
    onError: (err: unknown) => {
      const apiErr = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      showToast({
        type: "error",
        message:
          apiErr.response?.data?.message ??
          (err instanceof Error ? err.message : t("editProfile.saveFailed")),
      });
    },
  });

  const { mutateAsync: addBranchAsync, isPending: isAddingBranch } = useMutation({
    mutationFn: async ({
      name: branchName,
      location: branchLocation,
      openingHours,
    }: {
      name: string;
      location: BusinessLocation;
      openingHours: OpeningHours;
    }) => {
      const res = await businessService.addBranch({
        name: branchName,
        location: branchLocation,
        opening_hours: openingHours,
      });
      if (res.error || !res.data?.data) {
        throw new Error(
          res.error?.message ?? t("editProfile.business.saveFailed"),
        );
      }
      return res.data.data;
    },
    onSuccess: async (data) => {
      setBusinessForm((prev) => ({
        ...prev,
        branches: mapBranchesFromApi(data),
      }));
      queryClient.setQueryData(["business-info", data.id], data);
      await refreshBusinessInfo();
      setAddBranchVisible(false);
      showToast({ type: "success", message: t("saveToasts.branchAdded") });
    },
    onError: (err: unknown) => {
      showToast({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : t("editProfile.business.saveFailed"),
      });
    },
  });

  const { mutateAsync: updateBranchAsync, isPending: isUpdatingBranch } =
    useUpdateBranch({
      onSuccess: (data) => {
        setBusinessForm((prev) => ({
          ...prev,
          branches: mapBranchesFromApi(data),
        }));
        setEditingBranchId(null);
      },
    });

  const editingBranch = businessForm.branches.find(
    (branch) => branch.id === editingBranchId,
  );

  const { mutate: deleteBranch, isPending: isDeletingBranch } = useMutation({
    mutationFn: async (branchId: string) => {
      const res = await businessService.deleteBranch(branchId);
      if (res.error || !res.data?.data) {
        throw new Error(
          res.error?.message ?? t("editProfile.business.saveFailed"),
        );
      }
      return res.data.data;
    },
    onSuccess: async (data) => {
      setBusinessForm((prev) => ({
        ...prev,
        branches: mapBranchesFromApi(data),
      }));
      queryClient.setQueryData(["business-info", data.id], data);
      await refreshBusinessInfo();
      setPendingDeleteBranchId(null);
      showToast({ type: "success", message: t("saveToasts.branchRemoved") });
    },
    onError: (err: unknown) => {
      setPendingDeleteBranchId(null);
      showToast({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : t("editProfile.business.saveFailed"),
      });
    },
  });

  if (isPending || (isBusiness && isBusinessPending && !businessInfo)) {
    return <PageLoader />;
  }

  if (isError || !profile) {
    return (
      <View className="flex-1 bg-page dark:bg-dk-page items-center justify-center">
        <Text className="font-geist text-base text-gray-500 dark:text-dk-muted">
          {t("editProfile.loadFailed")}
        </Text>
      </View>
    );
  }

  if (isBusiness && isBusinessError && !businessInfo) {
    return (
      <View className="flex-1 bg-page dark:bg-dk-page items-center justify-center px-6">
        <Text className="font-geist text-base text-gray-500 dark:text-dk-muted text-center">
          {t("editProfile.business.loadFailed")}
        </Text>
      </View>
    );
  }

  const gradientColors = getPersonalityGradientColors(
    profile.personality_color,
  );

  const homeLocation: GeoLocation | null = profile.location
    ? {
        city: profile.location.city,
        region: profile.location.region ?? "",
        country: profile.location.country,
        latitude: profile.location.latitude ?? 0,
        longitude: profile.location.longitude ?? 0,
        street_address: profile.location.street_address ?? null,
        postal_code: profile.location.postal_code ?? null,
      }
    : null;
  const homeCityValue = homeLocation
    ? formatCity(homeLocation)
    : undefined;

  const socialSummary = SOCIAL_NETWORKS.filter(({ key }) => social[key].trim())
    .map(({ key }) => t(getSocialNetworkConfig(key).labelKey))
    .join(", ");

  const isSaveDisabled =
    !isViewDirty ||
    isSaving ||
    (view === "personal" && (bioOverLimit || usernameBlocking));

  const headerTitle =
    view === "personal"
      ? t("editProfile.personal.title")
      : view === "social"
        ? t("editProfile.social.title")
        : view === "business"
          ? t("editProfile.businessEditor.title")
          : t("editProfile.title");

  const isEditor = view !== "hub";

  return (
    <SafeAreaView
      edges={["bottom"]}
      className="flex-1 bg-page dark:bg-dk-page"
    >
      <Stack.Screen options={{ gestureEnabled: !isEditor }} />
      <PageHeader title={headerTitle} onBack={handleBack} />

      <KeyboardAwareScrollView
        key={view}
        className="flex-1"
        bottomOffset={isEditor ? EDIT_PROFILE_FOOTER_OFFSET : 0}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: isEditor ? 120 : 40 }}
      >
        {view === "hub" ? (
          <EditProfileHub
            avatarName={personal.username || profile.username || profile.name}
            avatarSrc={profile.profile_image_url ?? undefined}
            gradientColors={gradientColors}
            displayName={personal.username}
            username={personal.username}
            socialSummary={socialSummary}
            homeCity={homeCityValue}
            personalityName={profile.personality_name ?? undefined}
            email={profile.email}
            business={
              isBusiness
                ? {
                    name: businessForm.businessName,
                    type: businessForm.businessType,
                    branchCount: businessForm.branches.length,
                  }
                : undefined
            }
            onOpenBusiness={() => setView("business")}
            onOpenPersonal={() => setView("personal")}
            onOpenSocial={() => setView("social")}
            onOpenHomeCity={() => setIsLocationModalVisible(true)}
            onOpenPersonality={() =>
              router.push({
                pathname: "/personality",
                params: { isRetake: "true" },
              })
            }
            phoneValue={
              profile.phone_verified && profile.phone_number
                ? maskPhone(profile.phone_number)
                : undefined
            }
            onPressPhone={() => setIsPhoneModalVisible(true)}
          />
        ) : null}

        {view === "personal" ? (
          <EditProfilePersonalFields
            values={personal}
            onChange={updatePersonal}
            currentUsername={profile.username}
            onUsernameStatusChange={handleUsernameStatusChange}
            bioMaxLength={BIO_MAX_LENGTH}
            editable={!isSaving}
          />
        ) : null}

        {view === "social" ? (
          <EditProfileSocialFields
            values={social}
            onChange={updateSocial}
            editable={!isSaving}
          />
        ) : null}

        {view === "business" ? (
          <BusinessProfileFields
            values={businessForm}
            onChange={setBusinessForm}
            editable={!isSaving}
            showSectionLabel={false}
            onPressBusinessType={() => setTypePickerOpen(true)}
            onAddBranch={() => setAddBranchVisible(true)}
            onRemoveBranch={(branchId) => setPendingDeleteBranchId(branchId)}
            onEditBranch={(branchId) => setEditingBranchId(branchId)}
            addBranchIconColor={addBranchIconColor}
            requirements={typeRequirements}
            profileDetails={profileDetails}
            onChangeProfileDetails={setProfileDetails}
            bioAi={bioAi}
            showMedia
            mediaLimits={mediaLimits}
            onUpgradePress={() => void openInsightsOnWeb()}
            header={
              <View className="mx-6 mb-2 rounded-xl border border-gray-100 bg-soft px-3 py-3 dark:border-dk-border dark:bg-dk-elevated">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="font-geist text-xs uppercase tracking-wider text-gray-400 dark:text-dk-faint">
                      {t("editProfile.business.editingBusiness")}
                    </Text>
                    {canSwitchBusiness ? (
                      <Pressable
                        onPress={() => setBusinessPickerVisible(true)}
                        accessibilityRole="button"
                        accessibilityLabel={t(
                          "editProfile.business.switchBusiness",
                        )}
                        className="mt-0.5 flex-row items-center gap-1"
                      >
                        <Text
                          className="min-w-0 flex-1 font-geist-semibold text-sm text-ink dark:text-dk-text"
                          numberOfLines={1}
                        >
                          {businessInfo?.name ?? businessForm.businessName}
                        </Text>
                        <ChevronDown size={18} color="#9CA3AF" />
                      </Pressable>
                    ) : (
                      <Text
                        className="mt-0.5 font-geist-semibold text-sm text-ink dark:text-dk-text"
                        numberOfLines={1}
                      >
                        {businessInfo?.name ?? businessForm.businessName}
                      </Text>
                    )}
                  </View>
                  <LocalNotesButton
                    label={t("editProfile.business.viewProfile")}
                    onPress={() => {
                      if (!activeBusinessId) return;
                      router.push(
                        withViewOrigin(
                          `/business/${activeBusinessId}`,
                          "other",
                        ) as never,
                      );
                    }}
                    variant="light"
                    size="xs"
                    isWidthFull={false}
                    disabled={!activeBusinessId}
                    leftIcon={
                      <Building size={14} color={addBranchIconColor} />
                    }
                  />
                </View>
              </View>
            }
          />
        ) : null}
      </KeyboardAwareScrollView>

      {isEditor ? (
        <KeyboardStickyView
          style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
        >
          <BottomWrapper style={{ position: "relative" }}>
            <LocalNotesButton
              label={isSaving ? t("editProfile.saving") : t("editProfile.save")}
              onPress={() => saveSection(view)}
              variant="dark"
              disabled={isSaveDisabled}
            />
          </BottomWrapper>
        </KeyboardStickyView>
      ) : null}

      <HomeLocationFormModal
        visible={isLocationModalVisible}
        onClose={() => setIsLocationModalVisible(false)}
        initialLocation={homeLocation}
      />

      <PhoneVerificationModal
        visible={isPhoneModalVisible}
        onClose={() => setIsPhoneModalVisible(false)}
        verifiedPhone={profile.phone_verified ? profile.phone_number : null}
      />

      {isBusiness ? (
        <>
          <DropDown
            visible={typePickerOpen}
            options={businessTypeOptions}
            selected={businessForm.businessType}
            onApply={(value) =>
              setBusinessForm((prev) => ({ ...prev, businessType: value }))
            }
            onClose={() => setTypePickerOpen(false)}
            isSearchable
            searchPlaceholder={t("common.search")}
          />
          <OwnedBusinessPickerModal
            visible={businessPickerVisible}
            onClose={() => setBusinessPickerVisible(false)}
            businesses={ownedBusinesses}
            selectedId={activeBusinessId}
            isLoading={isFetchingOwned}
            error={ownedError}
            onRetry={() => void loadOwnedBusinesses()}
            onSelect={requestSwitchBusiness}
            isSaving={isSwitchingBusiness}
          />
          <AddBranchModal
            visible={addBranchVisible}
            onClose={() => setAddBranchVisible(false)}
            loading={isAddingBranch}
            onSave={async (branchName, branchLocation, openingHours) => {
              await addBranchAsync({
                name: branchName,
                location: branchLocation,
                openingHours,
              });
            }}
          />
          <AddBranchModal
            mode="edit"
            visible={editingBranchId !== null && editingBranch != null}
            onClose={() => setEditingBranchId(null)}
            loading={isUpdatingBranch}
            initial={
              editingBranch
                ? {
                    name: editingBranch.name,
                    location: editingBranch.location,
                    openingHours: editingBranch.openingHours,
                  }
                : undefined
            }
            onSave={async (branchName, branchLocation, openingHours) => {
              if (!editingBranchId) return;
              await updateBranchAsync({
                branchId: editingBranchId,
                name: branchName,
                location: branchLocation,
                openingHours,
              });
            }}
          />
          <ConfirmDeleteModal
            visible={pendingDeleteBranchId !== null}
            onClose={() => setPendingDeleteBranchId(null)}
            onConfirm={() => {
              if (pendingDeleteBranchId) {
                deleteBranch(pendingDeleteBranchId);
              }
            }}
            isLoading={isDeletingBranch}
            title={t("editProfile.business.removeBranch")}
            message={t("editProfile.business.removeBranchMessage")}
          />
        </>
      ) : null}
    </SafeAreaView>
  );
}
