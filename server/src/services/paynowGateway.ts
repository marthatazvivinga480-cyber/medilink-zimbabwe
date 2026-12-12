import { Paynow } from "paynow";

/**
 * Thin wrapper around the official Paynow Node SDK.
 *
 * Credentials and URLs come from environment variables so that no secret is
 * stored in the repository:
 *   PAYNOW_INTEGRATION_ID, PAYNOW_INTEGRATION_KEY,
 *   PAYNOW_RESULT_URL (public URL Paynow posts status updates to),
 *   PAYNOW_RETURN_URL (where the patient is sent after paying).
 */

export type PaynowInitResult =
  | { ok: true; redirectUrl: string; pollUrl: string }
  | { ok: false; error: string };

export type PaynowStatus = {
  reference: string;
  paynowReference: string;
  amount: number;
  status: string; // lower-cased by the SDK: "paid", "cancelled", "failed", "created", "sent", ...
  pollUrl: string;
};

export class PaynowNotConfiguredError extends Error {
  constructor() {
    super("Online payments are not configured on this server.");
    this.name = "PaynowNotConfiguredError";
  }
}

function getConfig() {
  const integrationId = process.env.PAYNOW_INTEGRATION_ID ?? "";
  const integrationKey = process.env.PAYNOW_INTEGRATION_KEY ?? "";
  const resultUrl = process.env.PAYNOW_RESULT_URL ?? "";
  const returnUrl = process.env.PAYNOW_RETURN_URL ?? "";
  if (!integrationId || !integrationKey || !resultUrl || !returnUrl) {
    throw new PaynowNotConfiguredError();
  }
  return { integrationId, integrationKey, resultUrl, returnUrl };
}

export function isPaynowConfigured() {
  try {
    getConfig();
    return true;
  } catch {
    return false;
  }
}

function client() {
  const c = getConfig();
  return new Paynow(c.integrationId, c.integrationKey, c.resultUrl, c.returnUrl);
}

/** Starts a hosted Paynow checkout and returns the URL to send the patient to. */
export async function initiatePaynowCheckout(params: {
  reference: string; // our Payment _id, so the callback can find the record
  authEmail: string;
  description: string;
  amount: number;
}): Promise<PaynowInitResult> {
  const paynow = client();
  const payment = paynow.createPayment(params.reference, params.authEmail);
  payment.add(params.description, params.amount);
  const response = await paynow.send(payment);
  if (!response.success) {
    return { ok: false, error: String(response.error ?? "Paynow rejected the payment request.") };
  }
  return {
    ok: true,
    redirectUrl: String(response.redirectUrl),
    pollUrl: String(response.pollUrl),
  };
}

/**
 * Verifies and parses the form-encoded status update Paynow posts to our result URL.
 * Throws if the hash does not match, so forged updates are rejected.
 */
export function parsePaynowResult(rawForm: string): PaynowStatus {
  const paynow = client();
  const parsed = paynow.parseStatusUpdate(rawForm);
  if (parsed.error) {
    throw new Error("Paynow returned an error in the status update.");
  }
  return {
    reference: String(parsed.reference),
    paynowReference: String(parsed.paynowReference ?? ""),
    amount: Number(parsed.amount),
    status: String(parsed.status).toLowerCase(),
    pollUrl: String(parsed.pollUrl ?? ""),
  };
}

/**
 * Asks Paynow directly for the current status of a transaction.
 * The poll URL returns a form-encoded, hash-signed body, so it is verified
 * the same way as the result callback. The SDK's pollTransaction() is not
 * used because it parses the reply as an initiation response.
 */
export async function pollPaynowStatus(pollUrl: string): Promise<PaynowStatus> {
  if (!pollUrl.startsWith("https://www.paynow.co.zw/") && !pollUrl.startsWith("https://paynow.co.zw/")) {
    throw new Error("Refusing to poll a non-Paynow URL.");
  }
  const response = await fetch(pollUrl, { method: "POST" });
  const body = await response.text();
  return parsePaynowResult(body);
}

/** Maps Paynow's status text to the payment status the app uses. */
export function mapPaynowStatus(status: string): "paid" | "failed" | "refunded" | "pending" {
  const s = status.toLowerCase();
  if (s === "paid" || s === "awaiting delivery" || s === "delivered") return "paid";
  if (s === "cancelled" || s === "failed") return "failed";
  // A refund is money going back to the patient, not a failed payment. It is
  // reported for review and never marks a paid payment as failed.
  if (s === "refunded") return "refunded";
  return "pending";
}
