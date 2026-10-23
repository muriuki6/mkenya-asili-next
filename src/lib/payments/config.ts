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
