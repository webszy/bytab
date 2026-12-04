export const promptProviders = [
  { id: 'web-search', label: 'Default Search', icon: 'search', group: 'Web Search', enabled: true, home: null, target: null },
  { id: 'chatgpt', label: 'ChatGPT', icon: 'chatgpt', group: 'AI Assistants', enabled: true, home: 'https://chatgpt.com/', target: 'https://chatgpt.com/?prompt=' },
  { id: 'claude', label: 'Claude', icon: 'claude', group: 'AI Assistants', enabled: true, home: 'https://claude.ai/', target: 'https://claude.ai/new?q=' },
  { id: 'grok', label: 'Grok', icon: 'grok', group: 'AI Assistants', enabled: true, home: 'https://grok.com/', target: 'https://grok.com/?q=' },
  { id: 'gemini', label: 'Gemini', icon: 'gemini', group: 'AI Assistants', enabled: true, home: 'https://gemini.google.com/app', target: null },
] as const;

export type PromptProvider = typeof promptProviders[number];
export type PromptService = PromptProvider['id'];

export function parsePromptProvider(value: unknown): PromptService {
  const provider = promptProviders.find(item => item.id === value);
  return provider?.enabled ? provider.id : 'web-search';
}

export function promptDestination(service: unknown, prompt: string) {
  const provider = promptProviders.find(item => item.id === service && item.enabled);
  const text = prompt.trim();
  if (!provider?.target || !text) return null;
  return { provider, url: provider.target + encodeURIComponent(text) };
}
