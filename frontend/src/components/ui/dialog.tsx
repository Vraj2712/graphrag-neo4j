import type { ComponentPropsWithoutRef } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

type DialogContentProps = ComponentPropsWithoutRef<typeof DialogPrimitive.Content>;

export function DialogContent({
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_0.3s_ease-out] data-[state=closed]:animate-[fade-out_0.2s_ease-in] dark:bg-black/60"
      />
      <DialogPrimitive.Content
        className={cn(
          "fixed right-0 top-0 z-50 h-[100dvh] w-full max-w-md overflow-y-auto border-l border-rule bg-paper-raised px-8 py-10 shadow-[-4px_0_24px_rgba(0,0,0,0.12)] outline-none dark:shadow-[-4px_0_24px_rgba(0,0,0,0.5)]",
          "data-[state=open]:animate-[drawer-in_0.35s_cubic-bezier(0.32,0.72,0,1)] data-[state=closed]:animate-[drawer-out_0.25s_cubic-bezier(0.32,0.72,0,1)]",
          className
        )}
        {...props}
      >
        <DialogPrimitive.Close
          aria-label="Close"
          className="absolute right-6 top-6 flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 hover:bg-ink/5 hover:text-accent"
        >
          <X size={16} weight="bold" />
        </DialogPrimitive.Close>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
