import { useTranslation } from "react-i18next";
import { useCreateCollectionStore } from "@/stores/useCreateCollectionStore";
import { useSaveToCollectionStore } from "@/stores/useSaveToCollectionStore";
import { closeSaveAfterCreateDelayed, isSaveFlowRequest, openCreateOverSave } from "@/utils/collectionCreateFlow";
import { showSavedToCollectionToast } from "@/utils/savedToast";
import { CreateCollectionSheet } from "./CreateCollectionSheet";
import { SaveToCollectionSheet } from "./SaveToCollectionSheet";

/** Mounted once in the app layout so the toast action can open the sheet from anywhere. */
export function SaveToCollectionHost() {
  const { t } = useTranslation();
  const pending = useSaveToCollectionStore((s) => s.pending);
  const close = useSaveToCollectionStore((s) => s.close);
  const request = useCreateCollectionStore((s) => s.request);
  const closeCreate = useCreateCollectionStore((s) => s.close);

  return (
    <SaveToCollectionSheet
      item={pending}
      onClose={close}
      onCreateNew={(parent) => {
        if (pending) openCreateOverSave(pending, parent);
      }}
      onAdded={(collection) => {
        close();
        showSavedToCollectionToast(collection.name, t);
      }}
    >
      {/* Nested inside the save sheet's modal: a sibling modal can't present over it on iOS. */}
      <CreateCollectionSheet
        request={isSaveFlowRequest(request) ? request : null}
        onClose={closeCreate}
        onCreated={closeSaveAfterCreateDelayed}
      />
    </SaveToCollectionSheet>
  );
}
