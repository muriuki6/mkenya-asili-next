import { mpesaConfigFromEnv } from "./mpesa";
import { pesapalConfigFromEnv } from "./pesapal";

/** Which payment methods are actually live. Nothing is offered that is not configured. */
export function availableMethods(env: NodeJS.ProcessEnv = process.env) {
  return { mpesa: mpesaConfigFromEnv(env) !== null, card: pesapalConfigFromEnv(env) !== null };
}
export function paymentsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const m = availableMethods(env);
  return m.mpesa || m.card;
}
/** Minutes a payment may stay PENDING before it is verified one last time and expired. */
export const PENDING_MINUTES = { mpesa: 10, pesapal: 60 } as const;

/**
 * Whether an order may be placed with no payment gateway connected.
 *
 * With no gateway the shop records the order as paid and hands over the piece
 * (the "arranged directly" mode, stated plainly at checkout). That is right for
 * development and for a deliberate demo, and wrong as a silent fallback on a live
 * site where a mistyped key would turn every checkout into a free one. So in
 * production it takes an explicit ALLOW_DEMO_ORDERS=1; anywhere else it is on.
 */
export function demoOrdersAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== "production" || env.ALLOW_DEMO_ORDERS === "1";
}
