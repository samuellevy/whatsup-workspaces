const DEBOUNCE_MS = 100;

interface WhatsAppObserverOptions {
  onChange: () => void;
}

/**
 * Observes WhatsApp Web's SPA DOM churn and debounces `onChange` so it only
 * fires once per burst of mutations instead of on every single one.
 */
export function createWhatsAppObserver({
  onChange,
}: WhatsAppObserverOptions): MutationObserver {
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(onChange, DEBOUNCE_MS);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return observer;
}
