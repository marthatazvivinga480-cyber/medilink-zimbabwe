# Refunds design (draft)

Status: draft for discussion. Nothing here is built yet, and the Paynow refund
path is unverified (see "Open questions").

## Current state

- A refund exists only as an admin-entered status and amount on a payment
  (`refundedAmount`, status `refunded`, `PATCH /api/payments/:id/status`).
  No money moves through any gateway, and no record of who asked for it or why
  is kept beyond the payment's own fields.
- Cancelling a paid appointment does not change the payment at all.
- Bug to fix with this work: `mapPaynowStatus` in
  `server/src/services/paynowGateway.ts` maps a Paynow status of `refunded` to
  `failed`. If Paynow ever reports a refund through the callback, a paid
  payment would be shown as failed. The mapping must be split into
  "paid", "refunded" and "failed".

## Scenarios

| # | Situation | Proposed outcome |
|---|---|---|
| 1 | Patient cancels a paid appointment more than `X` hours ahead | Full refund of the patient's paid amount |
| 2 | Patient cancels within `X` hours | No refund, or a partial refund (policy decision) |
| 3 | Doctor cancels a paid appointment | Full refund, regardless of timing |
| 4 | Doctor no-show, or a rescheduled slot the patient declines | Full refund |
| 5 | Consultation completed | No refund by default; admin may approve one as an exception |
| 6 | Duplicate or overpayment | Refund the excess only |
| 7 | Medical aid covered part of the fee | Refund only the patient's share, never the insurer's |

Policy values needed from the business: the cutoff `X`, the partial-refund rule
in scenario 2, and who may approve exceptions in scenario 5.

## Data model

New collection `refunds`:

- `paymentId`, `patientId`, `appointmentId`
- `amount` (USD, two decimal places), `reason` (enum: `patient_cancelled`,
  `doctor_cancelled`, `doctor_no_show`, `duplicate`, `admin_exception`, `other`)
- `status`: `requested` → `approved` → `processing` → `succeeded`, or `rejected`,
  or `failed`
- `requestedBy`, `approvedBy`, `decisionNote`
- `gatewayRefundId`, `failureReason`
- timestamps

`Payment.refundedAmount` is updated only from succeeded refunds, inside the same
transaction, so it can never drift from the refund records.

Invariant, checked on every write: `sum(succeeded refunds) + sum(processing
refunds) ≤ amountPaid`, and only patient-paid money is refundable.

## Flow

1. **Request.** An automatic rule (scenarios 1, 3, 4) creates a refund in
   `approved`. A patient request or an admin exception creates one in `requested`.
2. **Approval.** Admin approves or rejects `requested` refunds. Rejections need
   a note.
3. **Execute.** The server moves the refund to `processing` and calls the
   gateway, using the refund's own id as the idempotency key so a retry cannot
   refund twice.
4. **Confirm.** The gateway result arrives by callback or poll. `succeeded`
   updates `refundedAmount`, and the payment becomes `refunded` when the full
   amount is returned. `failed` leaves the payment unchanged and alerts an admin.
5. **Notify.** The patient is told when a refund is requested, approved and
   completed.

## Gateway options

- **Paynow refund API:** not verified. Ask Paynow whether their API supports
  refunds, what it needs (paynow reference, amount, reason) and how it reports
  the result.
- **Fallback if there is no API:** refunds are paid by bank transfer or EcoCash
  outside the app. The app records the admin's transfer reference and
  completes the refund. This is slower, so the design still works with this
  path marked as manual.

## API sketch

- `POST /api/payments/:id/refunds` (patient: request; admin: create exception)
- `GET /api/admin/refunds?status=requested` (admin queue)
- `PATCH /api/admin/refunds/:id` (approve or reject, with a note)
- `POST /api/admin/refunds/:id/execute` (gateway call or manual completion)

Every change writes an audit record with actor, time, before and after values.

## UI

- Patient: "Request refund" on a cancelled or eligible payment, showing the
  amount and status.
- Admin: a refund queue with approve, reject and execute actions.

## Tests to write first

- Patient cancels within the cutoff: no refund created.
- Doctor cancels: full refund, automatic.
- Refund never exceeds the amount paid, including with concurrent requests.
- Duplicate execution with the same idempotency key does not refund twice.
- Medical-aid payments refund only the patient share.
- A Paynow "refunded" status does not mark the payment failed.

## Open questions

1. What is the cancellation cutoff `X`, and is a partial refund allowed inside it?
2. Does Paynow support refunds through its API? If not, is manual transfer acceptable?
3. Who may approve exceptions: any admin, or a second person?
4. Should a refund be automatic on a doctor cancellation, or still reviewed?
