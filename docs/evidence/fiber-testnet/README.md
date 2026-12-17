# DropPay Fiber Testnet Evidence

Captured: 2026-12-15T12:44:37+01:00

## Environment
- Fiber version: 0.10.1
- Network: CKB testnet
- Node 1 RPC: localhost:8227
- Node 2 RPC: localhost:8237

## Evidence files
1. 01-node1-relay-peer.json: Node 1 connection to public relay 1.
2. 02-node1-channel.json: Node 1 channel state and balances.
3. 03-node2-relay-peer.json: Node 2 connection to public relay 2.
4. 04-node2-channel.json: Node 2 channel state and balances.
5. 05-sender-payment.json: Sender-side payment result.
6. 06-receiver-invoice.json: Receiver-side invoice result.

## Payment test
- Amount: 1 CKB (testnet)
- Payment hash: 0xae80d1f1d526305a4cb35625d43b292c30bc5aeb7a1e4def4339da364fe18f57
- Sender status: Success
- Receiver status: Paid
- Reported fee: 200100 shannons.

## Evidence limitations
The two nodes had ready channels to separate public relays, and both sides confirmed the payment. The exact hop-by-hop route was not independently captured.

The saved sender record excludes the payment preimage. The saved receiver record excludes the full signed invoice string.

These files are testnet evidence, not proof of production readiness.

7. 07-balance-reconciliation.md: Pre-payment versus post-payment balance analysis and verification correction.

## Second payment evidence

8. 08-node1-before-second-payment.json: Node 1 channel before the second payment.
9. 09-node2-before-second-payment.json: Node 2 channel before the second payment.
10. 10-node1-after-second-payment.json: Node 1 channel after the second payment.
11. 11-node2-after-second-payment.json: Node 2 channel after the second payment.
12. 12-second-sender-payment.json: Sender-side result, with preimage removed.
13. 13-second-receiver-invoice.json: Receiver-side result, with invoice address and signature removed.
14. 14-second-payment-reconciliation.md: Second payment and channel balance analysis.

The second independent payment test is documented in 14-second-payment-reconciliation.md.

15. 15-expiry-test-invoice-status.json: Sanitized receiver-side response showing Expired.
16. 16-expiry-test-reconciliation.md: Expiry test configuration, result and limitations.

## Invoice cancellation test

17. 17-cancellation-test-created.json: Sanitized invoice creation response.
18. 18-cancellation-test-before.json: Initial receiver status, Open.
19. 19-cancellation-test-result.json: Cancellation RPC response, Cancelled.
20. 20-cancellation-test-after.json: Independent receiver confirmation, Cancelled.
21. 21-cancellation-test-reconciliation.md: Complete cancellation test record.

## Invoice parsing test

`22-second-invoice-parsed.json` records Node 1 successfully parsing the second
invoice created by Node 2. The four checks passed:

- Payment hash: `0xcd053ad7f35b299a72681716caef5d7981e707dbeb7c3e110851f2a3638a0db9`
- Amount: 1 CKB (`100000000` shannons, `0x5f5e100`)
- Currency: `Fibt`
- Payee: Node 2 (`03bf817ed13e28ba7d553c3bfc8218dde2af573677b8001779cb2a8540592c89b3`)

The archived result excludes the raw invoice address and signature.
`parse_invoice` verifies the invoice contents can be decoded; it is not proof
of settlement. Settlement is recorded separately in the second-payment evidence.

## Receiver-side verification harness

- `23-receiver-verification-live.json`: Node 2 `get_invoice` was queried
  using the existing second-payment hash. All five checks passed:
  receiver status, payment hash, amount, currency, and payee.
- `24-live-verification-wrong-amount.json`: the same real invoice was
  checked with an intentionally incorrect expected amount. Verification
  correctly returned a rejection while the other four checks matched.

The verifier's eight offline unit tests also passed. These tests cover
valid paid invoices, non-paid statuses, incorrect payment hashes, amounts,
currencies, payees, and exclusion of sensitive fields from its report.

The harness does not yet implement purchase database association,
idempotent fulfilment, download authorization, or production RPC security.

## Live rejection of expired and cancelled invoices

- `25-live-expired-invoice-rejected.json`: the verifier queried the existing
  expired Node 2 invoice. It rejected the invoice because its receiver status
  was `Expired`; payment hash, amount, currency, and payee matched.
- `26-live-cancelled-invoice-rejected.json`: the verifier queried the existing
  cancelled Node 2 invoice. It rejected the invoice because its receiver
  status was `Cancelled`; the other four checks matched.

These were read-only checks against previously created invoices. No new
payment or invoice was created.

## RPC failure handling

- `27-live-unknown-invoice-rejected.json`: Node 2 returned JSON-RPC error
  code `-32000` for a synthetic unknown payment hash. The verifier rejected
  the lookup and returned a sanitized error.
- `28-live-rpc-unreachable-rejected.json`: a request to an unreachable
  local port was rejected with a safe connection error.

Two automated tests now cover these failure paths using mocked RPC
responses. They run as part of the Fiber verifier unit test suite.

## Successful DropPay purchase and file delivery

<!-- droppay-e2e-fiber-payment-2026-12-16 -->

**Date:** 16 December 2026
**Time:** 14:30 WAT (UTC+1).

| Check | Recorded result |
|---|---|
| Network | CKB testnet / Fiber testnet |
| Invoice amount | 1 CKB |
| Currency | `Fibt` |
| Sender payment status | `Success` |
| Receiver invoice status | `Paid` |
| Payment fee | 0.002001 CKB |
| Payment hash | `0xfae0716bc6cb94efbf9ffd690561da487f5ae3ab553c045e4f0996892ffb181d` |
| DropPay website | Confirmed payment |
| Protected download | Exact uploaded file downloaded successfully |

**Result:** Real Fiber testnet payment and buyer fulfilment both verified. The sender reported `Success`, the receiving node reported `Paid`, and the website confirmed payment before the buyer downloaded the uploaded file.

This is testnet evidence, not a claim of mainnet use or production readiness. Full invoices, payment preimages, and private credentials are intentionally excluded.
