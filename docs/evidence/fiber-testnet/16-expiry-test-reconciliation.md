# Fiber Invoice Expiry Test

Date: 2026-12-16
Network: CKB testnet
Fiber version: 0.10.1

## Test objective

Verify that an unpaid Fiber invoice automatically becomes Expired after its configured validity period.

## Test configuration

- Receiving node: Node 2
- RPC: localhost:8237
- Amount: 1 CKB
- Currency: Fibt
- Expiry: 60 seconds (0x3c)
- Description: DropPay expiry test - do not pay
- Payment hash: 0x7d6d39d1d26ec6d60681baecfb0c225114e432e9ba9198a8f3928777c0018cb9

## Result

- Invoice creation: successful.
- Invoice payment: none submitted.
- Receiver get_invoice status after expiry: Expired.
- Invoice amount and payment hash: matched expected values.

PASS: Fiber correctly reported the unpaid invoice as Expired.

## Evidence

15-expiry-test-invoice-status.json

## Limitations

This verifies Fiber invoice expiry behaviour. It does not yet prove that the DropPay backend rejects download requests for expired purchases. That requires application integration and an end-to-end test.

## Implementation requirement

The DropPay backend must check the receiver-side invoice status and must never grant download access for an unpaid expired invoice.
