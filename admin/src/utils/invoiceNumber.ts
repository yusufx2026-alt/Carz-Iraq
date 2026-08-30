/**
 * There is no invoices table (and no payment gateway that would trigger a
 * separate invoice-generation step to write one) -- this schema's "invoice"
 * is the payment record itself. Same "format the existing UUID PK into a
 * stable display shape" approach as utils/reportId.ts.
 */
export function formatInvoiceNumber(paymentId: string): string {
  return `INV-${paymentId.slice(0, 8).toUpperCase()}`;
}
