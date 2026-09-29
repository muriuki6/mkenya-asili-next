"use client";

export default function ConfirmSubmitButton({
  confirmText,
  children,
  className
}: {
  confirmText: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
      className={className ?? "text-xs font-semibold text-clay hover:underline"}
    >
      {children}
    </button>
  );
}
