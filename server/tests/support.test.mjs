import test from "node:test";
import assert from "node:assert/strict";

const { contactMessageSchema } = await import("../dist/routes/support.js");

const valid = {
  name: "Tendai Moyo",
  email: "tendai@example.com",
  topic: "Technical support",
  message: "I cannot find my appointment after booking.",
  website: "",
};

test("a complete, honest message is accepted and normalised", () => {
  const parsed = contactMessageSchema.safeParse({ ...valid, email: "  Tendai@Example.COM " });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.email, "tendai@example.com");
});

test("topics outside the allowed list are rejected", () => {
  assert.equal(contactMessageSchema.safeParse({ ...valid, topic: "Refund please" }).success, false);
});

test("an invalid email is rejected", () => {
  assert.equal(contactMessageSchema.safeParse({ ...valid, email: "not-an-email" }).success, false);
});

test("a message that is too short is rejected", () => {
  assert.equal(contactMessageSchema.safeParse({ ...valid, message: "hi" }).success, false);
});

test("a filled honeypot field makes the submission invalid", () => {
  assert.equal(contactMessageSchema.safeParse({ ...valid, website: "http://spam.example" }).success, false);
});
