import { PROVIDER_LABEL, type ProviderId } from "@/lib/oauth";

const ICONS: Record<ProviderId, JSX.Element> = {
  google: (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23 12.27c0-.8-.07-1.56-.2-2.3H12v4.35h6.17a5.28 5.28 0 0 1-2.29 3.46v2.87h3.7C21.74 18.65 23 15.7 23 12.27Z" />
      <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1.03 7.6-2.8l-3.7-2.87c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.02-6.45-4.74H1.74v2.97A11.5 11.5 0 0 0 12 23.5Z" />
      <path fill="#FBBC05" d="M5.55 14.19a6.9 6.9 0 0 1 0-4.38V6.84H1.74a11.5 11.5 0 0 0 0 10.32l3.81-2.97Z" />
      <path fill="#EA4335" d="M12 5.07c1.69 0 3.2.58 4.4 1.72l3.3-3.3C17.7 1.64 15.1.5 12 .5A11.5 11.5 0 0 0 1.74 6.84l3.81 2.97C6.46 7.09 9 5.07 12 5.07Z" />
    </svg>
  ),
  apple: (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.37 12.6c-.03-2.7 2.2-4 2.3-4.06-1.25-1.83-3.2-2.08-3.9-2.11-1.66-.17-3.24.98-4.08.98-.84 0-2.14-.96-3.52-.93-1.81.03-3.48 1.05-4.41 2.67-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.76 3.36 2.7 1.35-.05 1.86-.87 3.5-.87 1.63 0 2.09.87 3.52.84 1.45-.03 2.37-1.32 3.26-2.62 1.03-1.5 1.45-2.96 1.48-3.04-.03-.01-2.84-1.09-2.86-4.3ZM13.7 4.67c.75-.9 1.25-2.15 1.11-3.4-1.07.04-2.37.71-3.14 1.61-.69.8-1.29 2.07-1.13 3.29 1.2.09 2.41-.61 3.16-1.5Z" />
    </svg>
  ),
  facebook: (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path fill="#fff" d="M13.4 22v-8h2.7l.4-3.2h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.65V4.5c-.3 0-1.25-.1-2.4-.1-2.4 0-4.05 1.45-4.05 4.15v2.25H7.4V14h2.75v8h3.25Z" />
    </svg>
  )
};

/** "Or continue with" row. Each button starts the real OAuth flow; if a provider has no keys yet, /start says so on the sign-in page. */
export function SocialButtons({ next, verb = "Sign in" }: { next?: string; verb?: string }) {
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="mt-7">
      <div className="flex items-center gap-3 text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-stone" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-ink/15" /> or <span className="h-px flex-1 bg-ink/15" />
      </div>
      <div className="mt-5 grid gap-3">
        {(["google", "apple", "facebook"] as ProviderId[]).map((p) => (
          <a
            key={p}
            href={`/api/auth/${p}/start${q}`}
            className="flex min-h-[50px] items-center justify-center gap-3 rounded-full border border-ink/20 bg-white text-[0.9375rem] font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {ICONS[p]} {verb} with {PROVIDER_LABEL[p]}
          </a>
        ))}
      </div>
    </div>
  );
}
