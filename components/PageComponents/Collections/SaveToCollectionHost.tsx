import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";
import { showSavedToCollectionToast } from "@/utils/savedToast";
import { SaveToCollectionSheet } from "./SaveToCollectionSheet";

/** Mounted once in the app layout so the toast action can open the sheet from anywhere. */
export function SaveToCollectionHost() {
  const { t } = useTranslation();
  const router = useRouter();
  const pending = useSaveToCollectionStore((s) => s.pending);
  const close = useSaveToCollectionStore((s) => s.close);

  return (
    <SaveToCollectionSheet
      item={pending}
      onClose={close}
      onCreateNew={() => {
        if (!pending) return;
        close();
        router.push({
          pathname: "/collections/new",
          params: { item_type: pending.type, item_id: pending.id },
        });
      }}
      onAdded={(collection) => {
        close();
        showSavedToCollectionToast(collection.name, t);
      }}
    />
  );
}
