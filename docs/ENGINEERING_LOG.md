# DropPay Engineering Log

Purpose:
Record important engineering decisions, evidence,
problems, lessons and project contributions.

## 2026-12-14: Initial Fiber Testnet Setup

Owner: Blockchain / Fiber engineering

Decision:
Use the pinned Fiber v0.10.1 native Testnet installation.

Reason:
This is the documented Fiber release and provides
the native node needed for server-side payment integration.

Evidence:
- Fiber installer completed.
- CKB Testnet account created.
- fnn-cli info responded successfully.
- Fiber node version: 0.10.1.
- Two network peers were connected.
- No payment channels existed yet.

What this proves:
The initial Fiber installation and node RPC are working.

What this does not prove:
- Successful payment.
- Open payment channel.
- Receiver-side payment verification.
- DropPay backend integration.

Next action:
Fund the Testnet account and prepare the second node.

## Engineering Decisions

- Use CKB Testnet for the first payment demonstration.
- Defer RUSD and other assets until the CKB payment works.
- Do not build a custom CKB contract before proving the
  actual Fiber payment-to-download workflow.
- Never commit private keys, passwords or RPC credentials.

## 2026-12-14: First Testnet Account Funded

Owner: Blockchain / Fiber engineering

Evidence:
- Public CKB Testnet RPC responded successfully.
- get_tip_block_number returned a block height.
- ckb-cli wallet get-capacity returned 10000.0 CKB.
- Balance checked using the account's lock_arg.

What this proves:
The first Testnet CKB account is funded.

What this does not prove:
- A Fiber payment channel is open.
- A payment has succeeded.
- Receiver-side payment verification works.

Next action:
Prepare a separate second Fiber Testnet node and account.

## 2026-12-14: Two Fiber Nodes Operational

Owner: Blockchain / Fiber engineering

Evidence:
- Node 1 Fiber RPC responds on localhost:8227.
- Node 2 Fiber RPC responds on localhost:8237.
- Both nodes run Fiber v0.10.1.
- Node 1 and Node 2 have different public keys.
- Both report the same CKB Testnet chain hash.
- Both configured public CKB RPC endpoints responded.
- Both nodes report connected network peers.

Important distinction:
The connected peer counts do not prove that Node 1
and Node 2 are directly connected to each other.

Next architecture:
Use the documented Fiber Testnet public relay topology
with one public relay channel for each local node.

Outstanding:
- Verify Node 2 balance.
- Confirm public relay discovery.
- Open both payment channels.
- Generate and pay a receiver invoice.
- Independently verify payment at Node 2.

## 2026-12-14: Both Testnet Accounts Funded

Evidence:
- Node 1 balance: 10000 CKB.
- Node 2 balance: 10000 CKB.
- Both balances verified using CKB Testnet RPC.

## Public Relay Discovery

Evidence:
- Both local nodes discovered CkbaNode-1.
- Both local nodes discovered CkbaNode-2.
- Both public relays advertise Fiber v0.11.0-rc2.
- Both public relays require CHANNEL_V2.
- Local Fiber v0.10.1 nodes advertise CHANNEL_V2_OPTIONAL.

Compatibility decision:
Keep v0.10.1 for the initial test because official
release notes state V2 wire compatibility with v0.10.x.

Next action:
Connect Node 1 to Relay 1 and Node 2 to Relay 2.
Verify both connections before opening channels.

## 2026-12-15: First successful Fiber testnet payment

### Objective
Prove that two independently running local Fiber nodes can complete a payment using funded Fiber channels.

### Environment
- Network: CKB testnet
- Fiber version: 0.10.1
- Node 1 RPC: 127.0.0.1:8227
- Node 2 RPC: 127.0.0.1:8237

### Channel setup
- Node 1 connected to public relay 1.
- Node 1 channel ID: 0x2e9a10dcbffff8cfed406dd24c9baaeff228ed375d86f90e0ef1795dcdf5588e
- Node 1 reached ChannelReady.
- Node 2 connected to public relay 2.
- Node 2 channel ID: 0xb53d4e7ed5e1631ba1e22e8f0cd116bf6055554eceb9f652fdf9d7e6eb62531e
- Node 2 reached ChannelReady.
- Both channels showed 400 CKB local balance and 150 CKB remote balance.
- Both channels were enabled and reported no failure detail.

### Payment test
- Receiver: Node 2.
- Invoice method: new_invoice.
- Currency: Fibt.
- Amount: 1 CKB.
- Description: DropPay testnet payment.
- Sender: Node 1.
- Payment method: send_payment.
- Sender verification: get_payment returned Success and a payment preimage.
- Receiver verification: get_invoice returned Paid.
- Payment hash: 0xae80d1f1d526305a4cb35625d43b292c30bc5aeb7a1e4def4339da364fe18f57
- Reported routing fee: 200100 shannons (0.002001 CKB).
- No failure detail was reported.

### Result
PASS: A 1 CKB testnet Fiber payment completed between the two local nodes. Both sender-side and receiver-side RPC records independently confirmed success.

### Evidence limitations
The payment response did not provide an independently verified hop trace. The exact route taken through the network has not been recorded. This test does not establish production reliability or prove the DropPay storefront and download-delivery features.

### Decisions
- Stop spending time on basic channel setup for this initial payment demonstration.
- Move to implementation of the actual DropPay storefront and backend.
- Use receiver-side invoice/payment status verification as an input to the purchase-entitlement design.
- Never grant a download solely because a payment request was created. Require verified successful payment and an idempotent purchase record.

### Next actions
1. Inspect the existing repository structure and scaffold.
2. Select the backend implementation based on the current project files.
3. Implement creator product publishing and invoice creation.
4. Implement payment verification against the receiving Fiber node.
5. Add replay-safe purchase records and protected downloads.
6. Add buyer-facing checkout and creator-facing product management.

### Evidence archive
The captured RPC evidence is stored in `docs/evidence/fiber-testnet/`.
See its README for the file descriptions, test results and evidence limitations.

### Post-payment balance reconciliation
See `docs/evidence/fiber-testnet/07-balance-reconciliation.md`.
The post-payment balances reflect the 1 CKB transfer and reported 0.002001 CKB fee. The earlier static-balance verification failures were due to checking pre-payment values against post-payment snapshots.

## 2026-12-16: Second successful Fiber testnet payment

### Objective
Repeat the real sender-to-receiver payment using a fresh invoice, as required by the Fiber payment proof workstream.

### Test configuration
- Network: CKB testnet.
- Fiber version: 0.10.1.
- Sender: Node 1, RPC localhost:8227.
- Receiver: Node 2, RPC localhost:8237.
- Invoice amount: 1 CKB.
- Invoice currency: Fibt.
- Invoice expiry: 3600 seconds.
- New payment hash: 0xcd053ad7f35b299a72681716caef5d7981e707dbeb7c3e110851f2a3638a0db9.

### Result
- Sender get_payment: Success.
- Receiver get_invoice: Paid.
- Payment hashes matched.
- Reported fee: 200100 shannons (0.002001 CKB).
- Both channels remained ChannelReady and enabled.
- Both channel capacities remained 550 CKB.

### Balance evidence
Node 1 local balance changed from 398.997999 to 397.995998 CKB.
Node 2 local balance changed from 401 to 402 CKB.
The corresponding remote balance changes were also captured.

All seven payment verification checks passed.

See docs/evidence/fiber-testnet/14-second-payment-reconciliation.md and evidence files 08 through 13.

### Result and limitations
PASS: A second independent 1 CKB testnet payment completed and was confirmed by both nodes.

The exact hop-by-hop route was not independently recorded. No claim of production reliability is made.

### Next action
Define and agree the Fiber-to-backend integration contract before implementing the application integration.

## 2026-12-16: Fiber invoice expiry test

A 1 CKB Fibt invoice was created on Node 2 with a 60-second expiry. No payment was submitted. A subsequent get_invoice call returned Expired.

PASS: Fiber's invoice expiry behaviour was confirmed.

Evidence: docs/evidence/fiber-testnet/15-expiry-test-invoice-status.json and 16-expiry-test-reconciliation.md.

Limitation: DropPay application-level download rejection remains to be implemented and tested.

## 2026-12-16: Fiber invoice cancellation test

Created a fresh 1 CKB Fibt invoice on Node 2 with a one-hour expiry.
The initial get_invoice response returned Open.
The cancel_invoice RPC returned Cancelled.
A subsequent independent get_invoice request also returned Cancelled.

PASS: Fiber invoice cancellation behaviour verified.

No payment was submitted.

Evidence:
- docs/evidence/fiber-testnet/17-cancellation-test-created.json
- docs/evidence/fiber-testnet/18-cancellation-test-before.json
- docs/evidence/fiber-testnet/19-cancellation-test-result.json
- docs/evidence/fiber-testnet/20-cancellation-test-after.json
- docs/evidence/fiber-testnet/21-cancellation-test-reconciliation.md

Limitation: DropPay backend rejection of cancelled purchases remains
to be implemented and tested.

## 2026-12-16: Fiber invoice parsing verified

Node 1 successfully called `parse_invoice` on the second 1 CKB `Fibt` invoice
created by Node 2. The four verification checks passed: payment hash, amount,
currency, and payee identity. The sanitized result is archived at
`docs/evidence/fiber-testnet/22-second-invoice-parsed.json`.

This confirms invoice decoding and field extraction. It does not establish
payment settlement by itself; sender-side `Success` and receiver-side `Paid`
were verified separately in the second-payment test. The archived JSON was
checked for payment-preimage, invoice-address, and signature fields before
publication.

## 2026-12-16: Receiver-side invoice verifier tested against Node 2

Added `scripts/fiber/verify_invoice.py` and
`tests/fiber/test_verify_invoice.py`.

Eight offline tests passed. The verifier was then run against the actual
Node 2 RPC endpoint (`127.0.0.1:8237`) using the previously settled second
1 CKB `Fibt` payment.

All five live checks passed: receiver status was `Paid`; payment hash,
amount, currency, and payee matched the expected values. A second live
read-only test deliberately supplied an incorrect expected amount and was
rejected, while the other four checks still matched.

Sanitized reports are stored in
`docs/evidence/fiber-testnet/23-receiver-verification-live.json` and
`docs/evidence/fiber-testnet/24-live-verification-wrong-amount.json`.
Neither report contains the raw invoice address, signature, or payment
preimage.

This verifies receiver-side invoice checking. It does not yet verify
purchase-to-invoice database association, replay prevention, idempotent
fulfilment, private download authorization, or secure production RPC
connectivity. Those remain integration requirements.

## 2026-12-16: Live rejection tests for expired and cancelled invoices

The receiver verifier was run against two existing Node 2 invoices.
The expired invoice returned `Expired`, and the cancelled invoice returned
`Cancelled`. Both were rejected by the verifier. In each case, the payment
hash, amount, currency, and payee checks matched.

Sanitized reports:
- `docs/evidence/fiber-testnet/25-live-expired-invoice-rejected.json`
- `docs/evidence/fiber-testnet/26-live-cancelled-invoice-rejected.json`

These were read-only tests. No new invoice or payment was created.
The eight offline regression tests were rerun after the live checks.

## 2026-12-16: Fiber RPC failure handling verified

Two additional live read-only failure checks passed.

A synthetic unknown payment hash queried against Node 2 returned JSON-RPC
error code `-32000`. The verifier rejected it and returned a sanitized
error without exposing the raw RPC message.

A request to an unreachable local RPC port was also rejected with a safe
connection error. Neither test created an invoice or sent a payment.

Added automated tests for both RPC error handling and network unavailability.
Live reports:
- `docs/evidence/fiber-testnet/27-live-unknown-invoice-rejected.json`
- `docs/evidence/fiber-testnet/28-live-rpc-unreachable-rejected.json`

## End-to-end Fiber testnet purchase and fulfilment

<!-- droppay-e2e-fiber-payment-2026-12-16 -->

- **Test date:** 16 December 2026
- **Test time:** 14:30 WAT (UTC+1).
- **Network:** CKB testnet / Fiber testnet
- **Invoice amount:** 1 CKB
- **Currency:** `Fibt`
- **Sender status:** `Success` (Node 1, `get_payment`)
- **Receiver status:** `Paid` (Node 2, `get_invoice`)
- **Payment fee:** 0.002001 CKB
- **Payment hash:** `0xfae0716bc6cb94efbf9ffd690561da487f5ae3ab553c045e4f0996892ffb181d`
- **Website confirmation:** The DropPay purchase page confirmed the payment.
- **Download and fulfilment:** The buyer successfully downloaded the exact file uploaded by the creator. Confirmed by the user.

**Outcome:** A real 1 CKB Fiber testnet payment was sent, independently confirmed by the receiving node, reflected by the DropPay website, and followed by successful delivery of the purchased file.

**Evidence boundary:** This records one successful testnet purchase. It does not establish mainnet readiness or production deployment. No full invoice, payment preimage, RPC credentials, or private credentials are included in this record.
