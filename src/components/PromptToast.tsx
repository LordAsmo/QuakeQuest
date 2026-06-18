import type { PromptMessage } from "../game/types";

export default function PromptToast({ prompt }: { prompt: PromptMessage | null }) {
  if (!prompt) return null;
  return (
    <div className="prompt" role="status" aria-live="polite">
      <div className="prompt-label">Emergency subtitle</div>
      <div className="prompt-text">{prompt.text}</div>
    </div>
  );
}
