import { ref } from "vue"

export function useConfirmation() {
  const showConfirmDialog = ref(false)
  const confirmTitle = ref("")
  const confirmMessage = ref("")
  const confirmLabel = ref("Konfirmasi")
  const confirmVariant = ref("primary")
  const confirmAction = ref<(() => void) | null>(null)

  function displayConfirmation(
    title: string,
    message: string,
    action: () => void,
    label: string = "Konfirmasi",
    variant: "primary" | "danger" = "primary"
  ) {
    confirmTitle.value = title
    confirmMessage.value = message
    confirmLabel.value = label
    confirmVariant.value = variant
    confirmAction.value = action
    showConfirmDialog.value = true
  }

  function confirm() {
    if (confirmAction.value) confirmAction.value()
    showConfirmDialog.value = false
    confirmAction.value = null
  }

  function cancel() {
    showConfirmDialog.value = false
    confirmAction.value = null
  }

  return {
    // state
    showConfirmDialog,
    confirmTitle,
    confirmMessage,
    confirmLabel,
    confirmVariant,
    confirmAction,

    // methods
    displayConfirmation,
    confirm,
    cancel,
  }
}
