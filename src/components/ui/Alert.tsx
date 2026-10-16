import clsx from "clsx";

/**
 * Status message.
 *
 * Square, ruled on one edge, and never colour-only: the `tone` also sets a
 * word ("Problem" / "Done" / "Note") so the meaning survives without colour
 * perception. The system palette has no blue, so `info` is expressed in ink.
 */
export function Alert({
  tone = "error",
  title,
  children
}: {
  tone?: "error" | "success" | "info";
  title?: string;
  children: React.ReactNode;
}) {
  const styles = {
    error: { box: "border-danger/35 bg-danger/5", tag: "text-danger", word: "Problem" },
    success: { box: "border-brand/35 bg-brand/5", tag: "text-brand", word: "Done" },
    info: { box: "border-ink/20 bg-ink/[0.03]", tag: "text-ink", word: "Note" }
  }[tone];

  return (
    <div
      className={clsx("border-l-2 px-4 py-3", styles.box)}
      role={tone === "error" ? "alert" : "status"}
    >
      <p className={clsx("font-mono text-label uppercase tracking-wider", styles.tag)}>
        {title ?? styles.word}
      </p>
      <div className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink">{children}</div>
    </div>
  );
}
