import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { ArrowUp, Spinner } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  loading: boolean;
}

export interface ChatInputHandle {
  focus: () => void;
}

/**
 * Adapted from a Claude-style chat input: the file-upload control and model
 * selector are stripped out (this app has one fixed knowledge graph and one
 * fixed model), leaving just an auto-resizing textarea and a send button.
 */
export const ChatInput = forwardRef<ChatInputHandle, ChatInputProps>(
  ({ value, onChange, onSend, loading }, ref) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
    }));

    useEffect(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }, [value]);

    const canSend = value.trim().length > 0 && !loading;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (canSend) onSend();
      }
    };

    return (
      <div
        className={cn(
          "flex items-end gap-3 rounded-[28px] border bg-paper-raised px-5 py-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-colors duration-300 dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]",
          "border-rule focus-within:border-accent"
        )}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about the research corpus…"
          disabled={loading}
          className="flex-1 resize-none bg-transparent font-body text-[16px] leading-relaxed text-ink placeholder:text-ink-faint outline-none disabled:opacity-60"
        />
        <Button
          type="button"
          variant="primary"
          size="icon"
          onClick={onSend}
          disabled={!canSend}
          aria-label="Send question"
          className="h-9 w-9 shrink-0"
        >
          {loading ? (
            <Spinner size={16} weight="bold" className="animate-spin" />
          ) : (
            <ArrowUp size={16} weight="bold" />
          )}
        </Button>
      </div>
    );
  }
);
ChatInput.displayName = "ChatInput";
