import test from "node:test";
import assert from "node:assert/strict";
import { Paynow } from "paynow";

// Use synthetic sandbox-style values; no real credentials are involved.
process.env.PAYNOW_INTEGRATION_ID = "0000";
process.env.PAYNOW_INTEGRATION_KEY = "00000000-0000-0000-0000-000000000000";
process.env.PAYNOW_RESULT_URL = "https://example.test/api/payments/paynow/result";
process.env.PAYNOW_RETURN_URL = "https://example.test/dashboard/patient/payments";

const gateway = await import("../dist/services/paynowGateway.js");

// Build a form body signed the same way Paynow signs its status updates.
function signedUpdate(fields) {
  const client = new Paynow("0000", process.env.PAYNOW_INTEGRATION_KEY, "https://example.test/r", "https://example.test/b");
  const params = { ...fields };
  const hash = client.generateHash(params, process.env.PAYNOW_INTEGRATION_KEY);
  return new URLSearchParams({ ...params, hash }).toString();
}

test("status mapping: paid-type statuses settle, cancelled/failed do not", () => {
  assert.equal(gateway.mapPaynowStatus("Paid"), "paid");
  assert.equal(gateway.mapPaynowStatus("Awaiting Delivery"), "paid");
  assert.equal(gateway.mapPaynowStatus("Cancelled"), "failed");
  assert.equal(gateway.mapPaynowStatus("Failed"), "failed");
  // A refund must never be reported as a failed payment.
  assert.equal(gateway.mapPaynowStatus("Refunded"), "refunded");
  assert.equal(gateway.mapPaynowStatus("Created"), "pending");
  assert.equal(gateway.mapPaynowStatus("Sent"), "pending");
});

test("a correctly signed Paynow update is accepted and parsed", () => {
  const body = signedUpdate({
    reference: "6b1bb0c0cebadbf0cc88cc77",
    paynowreference: "12345",
    amount: "25.00",
    status: "Paid",
    pollurl: "https://www.paynow.co.zw/interface/poll/?guid=abc",
  });
  const update = gateway.parsePaynowResult(body);
  assert.equal(update.reference, "6b1bb0c0cebadbf0cc88cc77");
  assert.equal(update.status, "paid");
  assert.equal(update.amount, 25);
});

test("an update with a tampered amount is rejected", () => {
  const body = signedUpdate({
    reference: "6b1bb0c0cebadbf0cc88cc77",
    paynowreference: "12345",
    amount: "25.00",
    status: "Paid",
    pollurl: "https://www.paynow.co.zw/interface/poll/?guid=abc",
  }).replace("amount=25.00", "amount=2.50");
  assert.throws(() => gateway.parsePaynowResult(body));
});

test("an unsigned update is rejected", () => {
  const body = new URLSearchParams({ reference: "x", amount: "1", status: "Paid" }).toString();
  assert.throws(() => gateway.parsePaynowResult(body));
});

test("polling refuses URLs that are not Paynow's", async () => {
  await assert.rejects(() => gateway.pollPaynowStatus("https://evil.example.com/poll"), /non-Paynow/);
});

test("checkout is reported as not configured when credentials are missing", async () => {
  const saved = process.env.PAYNOW_INTEGRATION_KEY;
  delete process.env.PAYNOW_INTEGRATION_KEY;
  assert.equal(gateway.isPaynowConfigured(), false);
  process.env.PAYNOW_INTEGRATION_KEY = saved;
  assert.equal(gateway.isPaynowConfigured(), true);
});
