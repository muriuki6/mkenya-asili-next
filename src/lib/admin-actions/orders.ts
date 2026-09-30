"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { assertPermission } from "@/lib/admin/actor";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED"])
});

export async function updateOrderStatusAction(formData: FormData) {
  await assertPermission("orders.update");
  const parsed = schema.safeParse({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? "")
  });
  if (!parsed.success) redirect("/admin/orders");

  await db.update(orders).set({ status: parsed.data.status }).where(eq(orders.id, parsed.data.id));
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  redirect(`/admin/orders/${parsed.data.id}?success=1`);
}
