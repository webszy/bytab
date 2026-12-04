import { browser } from 'wxt/browser';
import { onMounted, ref } from 'vue';
import { parsePromptProvider, type PromptService } from '../utils/promptProviders';
import { storageKeys, withLocalLock } from '../utils/storage';

export function usePromptProvider() {
  const key = storageKeys.promptProvider;
  // A stored preference never selects a destination on the user's behalf.
  const value = ref<PromptService>('web-search');
  const saveError = ref('');

  onMounted(async () => {
    try {
      await withLocalLock(key, async () => {
        const stored = (await browser.storage.local.get(key))[key];
        if (stored !== undefined && stored !== parsePromptProvider(stored)) {
          await browser.storage.local.set({ [key]: 'web-search' });
        }
      });
    } catch {
      saveError.value = 'Could not read local settings. Reopen this tab to retry.';
    }
  });

  async function select(id: PromptService) {
    value.value = id;
    saveError.value = '';
    try {
      await withLocalLock(key, () => browser.storage.local.set({ [key]: id }));
    } catch {
      saveError.value = 'Could not save your provider. Your selection applies to this tab only.';
    }
  }

  return { value, select, saveError };
}
