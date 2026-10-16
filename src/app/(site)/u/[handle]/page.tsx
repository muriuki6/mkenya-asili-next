import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Container } from "@/components/ui/Container";

export async function generateMetadata({ params }: { params: { handle: string } }): Promise<Metadata> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.handle, params.handle))
    .limit(1);
  
  if (!user || !user.showPublicPassport) {
    return { title: "Profile not found" };
  }
  
  return {
    title: `${user.displayName || user.name} | Mkenya Asili`
  };
}

export default async function PublicProfilePage({ params }: { params: { handle: string } }) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.handle, params.handle))
    .limit(1);

  if (!user || !user.showPublicPassport) {
    notFound();
  }

  return (
    <Container className="py-12">
      <div className="rounded-[3px] border border-ink/15 bg-bone p-8">
        <h1 className="font-display text-3xl">{user.displayName || user.name}</h1>
        {user.bio && <p className="mt-4 text-stone">{user.bio}</p>}
        {user.showLocation && user.location && <p className="mt-2 text-sm text-stone">{user.location}</p>}
      </div>
    </Container>
  );
}
