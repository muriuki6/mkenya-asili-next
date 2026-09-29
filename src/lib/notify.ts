import "server-only";
import { db } from "@/db/client";
import { notifications } from "@/db/schema";

type NotifyInput = {
  userId: string;
  type: "ORDER" | "REWARD" | "IMPACT" | "SYSTEM";
  title: string;
  body: string;
};

export async function notify(input: NotifyInput) {
  await db.insert(notifications).values(input);
}
