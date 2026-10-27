import Link from "next/link";
import { Photo } from "@/components/media/Photo";

/**
 * The frame for sign-in and registration.
 *
 * `split` puts a photograph beside the form (registration); `centered` is a
 * single quiet card on a patterned ground (sign-in). Both keep the form the
 * only thing that asks for attention.
 */
export function AuthShell({
  variant,
  eyebrow,
  title,
  lede,
  photo,
  caption,
  children
}: {
  variant: "split" | "centered";
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  photo?: string;
  caption?: React.ReactNode;
  children: React.ReactNode;
}) {
  const header = (
    <>
      <p className="eyebrow flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
        {eyebrow}
      </p>
      <h1 className="mt-5 font-display text-[clamp(2rem,1.5rem+1.8vw,2.9rem)] leading-[1.05] text-ink">{title}</h1>
      {lede && <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-stone">{lede}</p>}
    </>
  );

  if (variant === "split") {
    return (
      <div className="grid min-h-[calc(100dvh-5rem)] lg:grid-cols-2">
        <aside className="relative hidden overflow-hidden bg-ink lg:block" aria-hidden="true">
          <Photo name={photo ?? "craft-bracelet"} ratio="tall" sizes="50vw" priority className="!absolute !inset-0 !aspect-auto h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
          {caption && (
            <p className="absolute inset-x-10 bottom-12 max-w-sm font-display text-[1.75rem] leading-tight text-bone">{caption}</p>
          )}
        </aside>
        <div className="flex items-center px-5 py-10 sm:px-10 sm:py-12 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            {header}
            <div className="mt-8">{children}</div>
            {/* On a phone the photograph is not shown, so its caption moves
                below the form rather than being lost. */}
            {caption && (
              <p className="mt-10 border-t border-ink/12 pt-6 font-display text-[1.25rem] leading-snug text-ink lg:hidden">
                {caption}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-ground flex min-h-[calc(100dvh-5rem)] items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md rounded-[14px] border border-ink/12 bg-bone px-6 py-9 shadow-[0_30px_60px_-40px_rgb(20_18_15/0.5)] sm:px-10">
        {header}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

export function AuthSwitch({ prompt, href, label }: { prompt: string; href: string; label: string }) {
  return (
    <p className="mt-6 text-center text-[0.875rem] text-stone">
      {prompt}{" "}
      <Link href={href} className="hit-inline font-semibold text-brand underline-offset-4 hover:underline">
        {label}
      </Link>
    </p>
  );
}
