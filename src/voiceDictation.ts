type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type SpeechEngine = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechConstructor = new () => SpeechEngine;
declare global {
  interface Window {
    SpeechRecognition?: SpeechConstructor;
    webkitSpeechRecognition?: SpeechConstructor;
  }
}

type TextField = HTMLInputElement | HTMLTextAreaElement | HTMLElement;

/** Adds one microphone to the focused editable field, including rich text editors. */
export function installVoiceDictation() {
  const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!SpeechRecognition) return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "voice-dictation-button";
  button.hidden = true;
  button.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg>';
  const status = document.createElement("span");
  status.className = "sr-only";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  document.body.append(button, status);

  let field: TextField | null = null;
  let engine: SpeechEngine | null = null;
  let listening = false;
  let originalPaddingRight = "";
  let originalPaddingBottom = "";

  function editable(target: EventTarget | null): TextField | null {
    if (!(target instanceof HTMLElement)) return null;
    const candidate = target.closest("input, textarea, [contenteditable='true']");
    if (!candidate || !(candidate instanceof HTMLElement)) return null;
    if (candidate instanceof HTMLInputElement) {
      if (!["text", "search", "email", "url", "tel"].includes(candidate.type) || candidate.disabled || candidate.readOnly) return null;
    } else if (candidate instanceof HTMLTextAreaElement) {
      if (candidate.disabled || candidate.readOnly) return null;
    } else if (!candidate.isContentEditable) return null;
    return candidate;
  }

  function position() {
    if (!field || !field.isConnected) return;
    const rect = field.getBoundingClientRect();
    button.style.left = `${Math.max(4, Math.min(window.innerWidth - 36, rect.right - 37))}px`;
    button.style.top = `${Math.max(4, Math.min(window.innerHeight - 36, rect.bottom - 37))}px`;
    button.hidden = rect.bottom < 0 || rect.top > window.innerHeight;
  }

  function finish() {
    listening = false;
    button.classList.remove("is-listening");
    button.setAttribute("aria-pressed", "false");
    button.title = "Dicter du texte";
  }

  function release() {
    engine?.abort();
    engine = null;
    finish();
    if (field) {
      field.style.paddingRight = originalPaddingRight;
      field.style.paddingBottom = originalPaddingBottom;
    }
    field = null;
    button.hidden = true;
  }

  function insert(text: string) {
    if (!field || !text) return;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      const start = field.selectionStart ?? field.value.length;
      const end = field.selectionEnd ?? start;
      const prefix = field.value.slice(0, start);
      const insertion = `${prefix && !/\s$/.test(prefix) ? " " : ""}${text.trim()}`;
      const next = prefix + insertion + field.value.slice(end);
      const setter = Object.getOwnPropertyDescriptor(
        field instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype,
        "value",
      )?.set;
      setter?.call(field, next);
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
      field.setSelectionRange(start + insertion.length, start + insertion.length);
    } else {
      field.focus();
      const insertion = `${field.textContent?.trim() ? " " : ""}${text.trim()}`;
      document.execCommand("insertText", false, insertion);
    }
    status.textContent = "Texte transcrit et ajouté au champ.";
  }

  document.addEventListener("focusin", (event) => {
    if (event.target === button) return;
    const next = editable(event.target);
    if (next === field) return;
    release();
    if (!next) return;
    field = next;
    originalPaddingRight = next.style.paddingRight;
    originalPaddingBottom = next.style.paddingBottom;
    next.style.paddingRight = "2.75rem";
    if (next instanceof HTMLTextAreaElement || next.isContentEditable) next.style.paddingBottom = "2.5rem";
    const label = next.getAttribute("aria-label") || (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement ? next.labels?.[0]?.textContent : null) || "ce champ";
    button.setAttribute("aria-label", `Dicter dans ${label.trim()}`);
    button.setAttribute("aria-pressed", "false");
    button.title = "Dicter du texte";
    button.hidden = false;
    position();
  });
  button.addEventListener("pointerdown", (event) => event.preventDefault());
  button.addEventListener("click", () => {
    if (!field) return;
    if (listening) {
      engine?.stop();
      finish();
      return;
    }
    engine = new SpeechRecognition();
    engine.lang = "fr-FR";
    engine.continuous = true;
    engine.interimResults = false;
    engine.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) insert(event.results[i][0].transcript);
      }
    };
    engine.onerror = (event) => {
      status.textContent = event.error === "not-allowed" ? "Autorisez le microphone dans le navigateur pour dicter." : `Dictée vocale interrompue : ${event.error}.`;
      finish();
    };
    engine.onend = finish;
    try {
      engine.start();
      listening = true;
      button.classList.add("is-listening");
      button.setAttribute("aria-pressed", "true");
      button.title = "Arrêter la dictée";
      status.textContent = "Dictée en cours. Parlez puis cliquez de nouveau sur le micro pour arrêter.";
    } catch {
      finish();
      status.textContent = "Impossible de démarrer la dictée vocale.";
    }
  });
  window.addEventListener("scroll", position, true);
  window.addEventListener("resize", position);
}
