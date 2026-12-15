# Fiber Invoice Cancellation Test

Date: 2026-12-16
Network: CKB testnet
Fiber version: 0.10.1

## Objective
Verify that an unpaid, open Fiber invoice can be cancelled and that
the receiving node subsequently reports Cancelled.

## Configuration
- Receiver: Node 2
- RPC: localhost:8237
- Amount: 1 CKB
- Currency: Fibt
- Invoice expiry: 3600 seconds
- Payment submitted: No
- Payment hash:
  0x9e3ba6dd70d212815a918212fa0c6be14a3e31234e194d30cc436365b00623f7

## Test sequence

1. Created a fresh invoice using new_invoice.
2. Queried it using get_invoice.
3. Confirmed the initial status was Open.
4. Called cancel_invoice once.
5. Received status Cancelled.
6. Queried the same payment hash again using get_invoice.
7. Receiver independently returned Cancelled.

## Result

PASS: Invoice cancellation succeeded.

PASS: Independent receiver-side verification returned Cancelled.

No payment was submitted and no payment preimage was used.

## Evidence files

- 17-cancellation-test-created.json
- 18-cancellation-test-before.json
- 19-cancellation-test-result.json
- 20-cancellation-test-after.json

## Limitations

This verifies Fiber invoice cancellation behaviour.
The DropPay backend has not yet been tested against a cancelled
purchase. Application-level download rejection remains outstanding.

## Implementation requirement

A cancelled invoice must never authorise a download.

The backend must preserve the payment-to-purchase association and
must not treat cancellation as successful payment.
