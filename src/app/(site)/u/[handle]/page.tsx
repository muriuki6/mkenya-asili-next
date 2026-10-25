import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { Container } from "@/components/ui/Container";
import { ProductImage } from "@/components/ui/ProductImage";
import { AvatarFace } from "@/components/account/AvatarFace";
import { getUserOwnedBracelets } from "@/lib/queries/account";
import { generatePassportNumber } from "@/lib/queries/profile";
import { avatarSrc } from "@/lib/avatar";
import { formatDate } from "@/lib/money";

async function findPublic(handle: string) {
  const [user] = await db.select().from(users).where(eq(users.handle, handle.toLowerCase())).limit(1);
  // Off means off: a private passport is indistinguishable from one that does not exist.
  if (!user || !user.showPublicPassport || user.status !== "ACTIVE") return null;
  return user;
}

export async function generateMetadata({ params }: { params: { handle: string } }): Promise<Metadata> {
  const user = await findPublic(params.handle);
  if (!user) return { title: "Passport not found" };
  return { title: `${user.displayName || user.name} · Asili passport` };
}

/**
 * A person's public passport.
 *
 * Only what they have chosen to share. Email, phone, date of birth and social
 * links are never rendered here; the bracelets and the place are each behind
 * their own switch in settings.
 */
export default async function PublicPassportPage({ params }: { params: { handle: string } }) {
  const user = await findPublic(params.handle);
  if (!user) notFound();

  const name = user.displayName || user.name;
  const owned = user.showBracelets ? await getUserOwnedBracelets(user.id) : [];

  return (
    <Container className="py-12">
      <article className="overflow-hidden rounded-[3px] bg-ink text-bone">
        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[auto_1fr] md:gap-12">
          <div className="flex justify-center md:justify-start">
            <div className="text-center"><div className="mx-auto h-32 w-32 overflow-hidden rounded-full border border-bone/25 bg-bone/10"><AvatarFace src={avatarSrc(user)} name={name} /></div><p className="mt-3 font-mono text-label text-bone/70">{owned.length} {owned.length === 1 ? "bracelet" : "bracelets"}</p></div>
          </div>
          <div>
            <p className="font-mono text-label uppercase tracking-wider text-brand-tint">Asili passport</p>
            <h1 className="mt-2 font-display text-display-sm break-words text-bone">{name}</h1>
            <p className="mt-1.5 text-[0.9375rem] text-bone/70">
              @{user.handle}
              {user.showLocation && user.location ? ` · ${user.location}` : ""}
            </p>
            {user.bio && <p className="mt-4 max-w-measure leading-relaxed text-bone/85">{user.bio}</p>}
            <p className="mt-6 font-mono text-[0.8125rem] text-bone/60">
              {generatePassportNumber(user.id)} · Issued {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
      </article>

      {owned.length > 0 && (
        <section aria-labelledby="owned" className="mt-10">
          <h2 id="owned" className="font-display text-title-sm">Bracelets {name.split(" ")[0]} wears</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {owned.map((b) => (
              <li key={b.code} className="flex items-center gap-4 border border-ink/15 bg-bone p-4">
                <ProductImage imageId={b.imageId} alt={`${b.designName} design`} placeholderSize="sm" className="h-16 w-16 shrink-0 rounded" />
                <div className="min-w-0">
                  <p className="truncate font-display text-title-xs">{b.designName}</p>
                  <p className="font-mono text-meta text-stone">{b.code}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
