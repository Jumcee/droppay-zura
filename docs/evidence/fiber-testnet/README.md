# DropPay Fiber Testnet Evidence

DropPay is a storefront for downloadable resources sold by Web3 educators, bootcamp communities and developers. Sellers often have to check payment manually before sending a file; DropPay instead checks the invoice with its configured Fiber receiving node before unlocking the download.

This directory contains sanitized CKB testnet and Fiber testnet records supporting that payment flow: two node-to-node payments, invoice lifecycle checks, receiver-side verification, RPC failure handling and one completed DropPay purchase.

## Environment

- Fiber version: 0.10.1.
- Network: CKB testnet / Fiber testnet.
- Node 1 RPC: `127.0.0.1:8227`.
- Node 2 RPC: `127.0.0.1:8237`.
- Invoice currency used in the tests: `Fibt`.

The RPC endpoints were local to the test environment. This evidence does not imply that either RPC endpoint was exposed publicly.

## Evidence index

### First node-to-node payment

| File | Contents |
|---|---|
| `01-node1-relay-peer.json` | Node 1 connection to its public relay. |
| `02-node1-channel.json` | Node 1 channel state and balances. |
| `03-node2-relay-peer.json` | Node 2 connection to its public relay. |
| `04-node2-channel.json` | Node 2 channel state and balances. |
| `05-sender-payment.json` | Sender-side payment result; payment preimage removed. |
| `06-receiver-invoice.json` | Receiver-side invoice result; full signed invoice string removed. |
| `07-balance-reconciliation.md` | Pre-payment and post-payment balance analysis, including the correction to an earlier comparison against post-payment values. |

### Second node-to-node payment

| File | Contents |
|---|---|
| `08-node1-before-second-payment.json` | Node 1 channel state before payment two. |
| `09-node2-before-second-payment.json` | Node 2 channel state before payment two. |
| `10-node1-after-second-payment.json` | Node 1 channel state after payment two. |
| `11-node2-after-second-payment.json` | Node 2 channel state after payment two. |
| `12-second-sender-payment.json` | Sender-side result; payment preimage removed. |
| `13-second-receiver-invoice.json` | Receiver-side result; invoice address and signature removed. |
| `14-second-payment-reconciliation.md` | Second payment configuration, result and channel balance analysis. |

### Invoice expiry

| File | Contents |
|---|---|
| `15-expiry-test-invoice-status.json` | Sanitized receiver response showing the invoice as `Expired`. |
| `16-expiry-test-reconciliation.md` | Expiry test setup, result and limitations. No payment was sent for this invoice. |

### Invoice cancellation

| File | Contents |
|---|---|
| `17-cancellation-test-created.json` | Sanitized invoice creation response. |
| `18-cancellation-test-before.json` | Receiver status before cancellation (`Open`). |
| `19-cancellation-test-result.json` | `cancel_invoice` response (`Cancelled`). |
| `20-cancellation-test-after.json` | Independent receiver query confirming `Cancelled`. |
| `21-cancellation-test-reconciliation.md` | Cancellation test sequence and result. No payment was sent for this invoice. |

### Invoice parsing and receiver-side verification

`22-second-invoice-parsed.json` records Node 1 parsing the second invoice created by Node 2. The decoded fields matched:

- Payment hash: `0xcd053ad7f35b299a72681716caef5d7981e707dbeb7c3e110851f2a3638a0db9`.
- Amount: 1 CKB (`100000000` shannons, `0x5f5e100`).
- Currency: `Fibt`.
- Payee: Node 2.

The parsed result excludes the raw invoice address and signature. Parsing verifies that the invoice fields can be decoded; it is not itself evidence of payment settlement.

| File | Contents |
|---|---|
| `23-receiver-verification-live.json` | Live read-only query to Node 2 for the settled second payment. Receiver status, payment hash, amount, currency and payee checks passed. |
| `24-live-verification-wrong-amount.json` | The same invoice checked with an intentionally incorrect expected amount. Verification rejected the mismatch. |

The standalone verifier initially passed eight offline unit tests. The current test file contains 10 unit tests, including the later RPC error and unreachable-node cases. Run them with:

```bash
python3 -m unittest discover -s tests/fiber -v
```

### Expired and cancelled invoice rejection

| File | Contents |
|---|---|
| `25-live-expired-invoice-rejected.json` | The verifier rejected an existing invoice whose receiver status was `Expired`. |
| `26-live-cancelled-invoice-rejected.json` | The verifier rejected an existing invoice whose receiver status was `Cancelled`. |

These were read-only checks against existing invoices. No new invoice or payment was created for these checks.

### RPC error handling

| File | Contents |
|---|---|
| `27-live-unknown-invoice-rejected.json` | Node 2 returned JSON-RPC error code `-32000` for a synthetic unknown payment hash; the verifier rejected the lookup and returned a sanitized error. |
| `28-live-rpc-unreachable-rejected.json` | The verifier rejected a request to an unreachable local RPC port with a safe connection error. |

The two RPC failure cases also have automated unit-test coverage using mocked RPC responses.

## Successful DropPay purchase and file delivery

A separate application-level test was performed on 16 December 2026:

| Check | Recorded result |
|---|---|
| Network | CKB testnet / Fiber testnet |
| Invoice amount | 1 CKB |
| Currency | `Fibt` |
| Sender Node 1 status | `Success` |
| Receiver Node 2 status | `Paid` |
| Reported payment fee | 0.002001 CKB |
| Payment hash | `0xfae0716bc6cb94efbf9ffd690561da487f5ae3ab553c045e4f0996892ffb181d` |
| DropPay purchase page | Displayed payment confirmation |
| File delivery | Buyer downloaded the exact file uploaded by the creator |

The test demonstrated one real testnet payment followed by application confirmation and file delivery. It is recorded in `docs/ENGINEERING_LOG.md`; this directory does not contain a separate raw invoice or payment-preimage record for it.

## What this evidence establishes

- Two independent local Fiber nodes completed two separate 1 CKB testnet payments, with sender-side `Success` and receiver-side `Paid` records.
- Invoice parsing exposed the expected payment hash, amount, currency and payee fields.
- The receiver-side verifier accepted the expected paid invoice and rejected an intentionally incorrect amount.
- Expired, cancelled, unknown-invoice and unreachable-RPC cases were rejected by the verifier.
- A later DropPay test completed a real 1 CKB testnet purchase and delivered the creator-uploaded file after the application displayed payment confirmation.

## Evidence notes

- These records are from CKB testnet / Fiber testnet. They do not establish mainnet readiness or production reliability.
- The exact hop-by-hop route for the first two node-to-node payments was not independently captured. The application-level purchase record documents one successful test, not every possible failure or adversarial case.
- Payment preimages, full signed invoice strings and private credentials are omitted from the published evidence where applicable. Keep RPC credentials, wallet secrets and private keys out of the repository.
