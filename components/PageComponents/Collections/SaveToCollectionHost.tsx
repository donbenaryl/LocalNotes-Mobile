import { useTranslation } from "react-i18next";
import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";
import { showSavedToCollectionToast } from "@/utils/savedToast";
import { SaveToCollectionSheet } from "./SaveToCollectionSheet";

/** Mounted once in the app layout so the toast action can open the sheet from anywhere. */
export function SaveToCollectionHost() {
  const { t } = useTranslation();
  const pending = useSaveToCollectionStore((s) => s.pending);
  const close = useSaveToCollectionStore((s) => s.close);
  const openCreate = useCreateCollectionStore((s) => s.open);

  return (
    <SaveToCollectionSheet
      item={pending}
      onClose={close}
      onCreateNew={(parent) => {
        if (!pending) return;
        close();
        openCreate({
          itemType: pending.type,
          itemId: pending.id,
          parentId: parent?.id,
          parentName: parent?.name,
        });
      }}
      onAdded={(collection) => {
        close();
        showSavedToCollectionToast(collection.name, t);
      }}
    />
  );
}
