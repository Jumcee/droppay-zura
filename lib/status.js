// Plain-language names for purchase states, with a colour tone.
export const STATUS = {
  CREATED: ['Starting', 'wait'], INVOICE_PENDING: ['Creating invoice', 'wait'],
  AWAITING_PAYMENT: ['Waiting for payment', 'wait'], PROCESSING: ['Processing', 'wait'],
  PAID_VERIFIED: ['Paid', 'good'], FULFILLED: ['Paid and downloaded', 'good'],
  FAILED: ['Failed', 'bad'], EXPIRED: ['Expired', 'bad'],
};
