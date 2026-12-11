// Minimal typings for the official `paynow` SDK, which ships without declaration files.
// Only the members MediLink uses are declared.
declare module "paynow" {
  export interface PaynowInitResponse {
    success: boolean;
    error?: string;
    redirectUrl?: string;
    pollUrl?: string;
    instructions?: string;
  }

  export interface PaynowStatusResponse {
    reference?: string;
    amount?: string;
    paynowReference?: string;
    pollUrl?: string;
    status?: string;
    error?: string;
  }

  export class PaynowPayment {
    add(title: string, amount: number, quantity?: number): this;
  }

  export class Paynow {
    constructor(integrationId: string, integrationKey: string, resultUrl: string, returnUrl: string);
    createPayment(reference: string, authEmail: string): PaynowPayment;
    send(payment: PaynowPayment): Promise<PaynowInitResponse>;
    parseStatusUpdate(rawForm: string): PaynowStatusResponse;
  }
}
