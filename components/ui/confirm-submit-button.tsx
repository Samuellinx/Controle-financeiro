"use client";

import { useFormStatus } from "react-dom";
import clsx from "clsx";

type ConfirmSubmitButtonProps = {
  children: React.ReactNode;
  message: string;
  pendingText?: string;
  className?: string;
};

export function ConfirmSubmitButton({
  children,
  message,
  pendingText = "Excluindo...",
  className,
}: ConfirmSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
      className={clsx(
        "inline-flex min-h-9 items-center justify-center rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {pending ? pendingText : children}
    </button>
  );
}
