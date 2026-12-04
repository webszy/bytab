import { ref } from 'vue';
import { openWebsite } from '../utils/navigation';
import { promptDestination, type PromptService } from '../utils/promptProviders';
import { searchWeb } from '../utils/webSearch';

export interface PromptRequest {
  service: PromptService;
  prompt: string;
}

export function usePromptNavigation() {
  const busy = ref(false);
  const feedback = ref('');

  async function send({ service, prompt }: PromptRequest) {
    if (busy.value || !prompt.trim()) return;
    busy.value = true;
    feedback.value = '';
    try {
      if (service === 'web-search') {
        await searchWeb(prompt);
      } else {
        const destination = promptDestination(service, prompt);
        if (destination) {
          // Record only the AI homepage, never the submitted prompt URL.
          await openWebsite(destination.provider.label, destination.url, destination.provider.home);
        }
      }
    } catch {
      feedback.value = service === 'web-search'
        ? 'Unable to open search results. Please try again.'
        : 'Could not open the selected AI service. Try again.';
    } finally {
      busy.value = false;
    }
  }

  return { busy, feedback, send };
}
