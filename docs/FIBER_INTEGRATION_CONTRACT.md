# DropPay Fiber-to-Backend Integration Contract

Status: Proposed technical handoff, pending agreement by both developers.
Owner: Blockchain/Fiber developer.
Implementer: Full-stack developer.
Reference: DropPay Project Master Brief, especially Workstreams B, C, D and E.

## 1. Purpose

Define how the DropPay backend creates a Fiber invoice for a purchase, checks payment at the creator's receiving Fiber node, and reports a trusted result to the application.

This contract supplements the master brief. It does not replace or silently change its requirements.

The first implementation must support one demonstration creator and one receiving Fiber node. Additional creator nodes and payment assets are later extensions.

## 2. Verified test configuration

The following configuration has completed two independent 1 CKB CKB-testnet payments:

- Fiber version: 0.10.1.
- Network: CKB testnet.
- Invoice currency: Fibt.
- Native payment asset: CKB.
- Amount in tests: 100000000 shannons = 1 CKB.
- Hex amount: 0x5f5e100.
- Invoice expiry used: 3600 seconds (0xe10).
- Receiver: Node 2.
- Receiver public key: 03bf817ed13e28ba7d553c3bfc8218dde2af573677b8001779cb2a8540592c89b3.
- Receiver RPC during local testing: http://127.0.0.1:8237/.
- Test sender: Node 1.
- Sender RPC during local testing: http://127.0.0.1:8227/.

Both channels reached ChannelReady. Two separate invoices were paid. For both payments, the sender returned Success and the receiver returned Paid.

Fibt is the Fiber invoice currency/network prefix for CKB testnet. The initial MVP test uses native CKB, not a UDT. No UDT type script was included in the tested invoices.

One CKB equals 100000000 shannons.

## 3. Network and runtime boundary

Node 2 is the proposed receiving node for the first demo creator.

The current RPC address 127.0.0.1:8237 is local to the machine/network namespace running Node 2.

It is not automatically reachable from the teammate's computer or from a separately hosted backend.

For local integration, run the backend in an environment that can securely reach Node 2.

For deployment, either:
- run the receiving Fiber node in the backend's private runtime/network; or
- configure secure private server-to-server connectivity to the receiving node.

Do not expose the Fiber RPC endpoint publicly without the node's supported authentication and suitable network restrictions.

Never put Fiber RPC credentials, signing material or private keys in browser code, public frontend environment variables, source control or application responses.

Configuration values must be supplied through server-side environment configuration. Example variable names:

- FIBER_RPC_URL
- FIBER_NETWORK
- FIBER_CURRENCY
- FIBER_RECEIVER_PUBKEY

Authentication must follow the actual Fiber node configuration. Do not assume that arbitrary username/password authentication is supported.

## 4. Invoice creation

The backend creates a purchase record before requesting an invoice.

For the tested native CKB testnet configuration, the receiving node call is:

    {
      "jsonrpc": "2.0",
      "id": 1,
      "method": "new_invoice",
      "params": [
        {
          "amount": "0x5f5e100",
          "currency": "Fibt",
          "description": "DropPay purchase <opaque-reference>",
          "expiry": "0xe10"
        }
      ]
    }

The description must not contain buyer passwords, email addresses, private information or other personal data.

The two successful test invoices were generated without supplying a caller-provided payment_preimage. Fiber returned a payment hash in the invoice data.

The backend must inspect the actual response and store at least:

- purchase ID;
- invoice address;
- payment hash;
- invoice currency;
- invoice amount;
- invoice creation timestamp;
- expiry duration and derived expiry time;
- payee public key;
- receiving node identity;
- expected product ID and creator ID.

The invoice response observed in testing contained:

- result.invoice_address;
- result.invoice.currency;
- result.invoice.amount;
- result.invoice.data.timestamp;
- result.invoice.data.payment_hash;
- result.invoice.data.attrs, including description, expiry_time and payee_public_key.

Do not assume an attribute's array position is permanent. Identify attributes by their type/name using the actual Fiber JSON representation.

The invoice address is returned to the buyer so the buyer can pay. Keep it out of diagnostic logs where practical.

## 5. Invoice creation response to the frontend

The proposed application endpoint from the master brief is:

    POST /api/products/:id/purchase

The backend should:
1. Load the product and its server-stored price and asset.
2. Create a unique purchase ID.
3. Select the configured receiving node for the creator.
4. Create one invoice for that purchase.
5. Store the invoice details and purchase association.
6. Return the invoice address and display information to the frontend.

Proposed response shape:

    {
      "purchaseId": "<purchase-id>",
      "status": "AWAITING_PAYMENT",
      "invoice": {
        "address": "<fiber-invoice-address>",
        "currency": "Fibt",
        "amount": "0x5f5e100",
        "amountShannons": "100000000",
        "expiresAt": "<ISO-8601 timestamp>"
      }
    }

This is a proposed DropPay API response, not a Fiber RPC response. The final API format must be agreed by both developers.

The backend, not the browser, determines the amount, currency, product, creator and receiving node. Never accept a buyer-supplied amount as authoritative.

## 6. Receiver-side payment verification

The backend must verify payment through the receiving node.

Use Fiber's receiver-side RPC method:

    {
      "jsonrpc": "2.0",
      "id": 2,
      "method": "get_invoice",
      "params": [
        {
          "payment_hash": "<stored-payment-hash>"
        }
      ]
    }

The tested successful response contained:
- result.invoice;
- result.invoice.data.payment_hash;
- result.invoice.amount;
- result.invoice.currency;
- result.invoice.data.attrs;
- result.status = "Paid".

The backend must verify all of the following against the immutable purchase record:

1. The RPC response has no JSON-RPC error.
2. The returned invoice payment hash equals the hash stored for this purchase.
3. The invoice status is exactly Paid for the regular-invoice MVP flow.
4. The amount equals the server-stored expected amount.
5. The currency/network code equals the expected value.
6. The invoice payee public key equals the configured receiving-node public key.
7. The invoice belongs to this purchase and has not already been used for another purchase.
8. The invoice is associated with the correct product and creator.

Use integer/BigInt arithmetic for shannon amounts. Do not use floating-point values for payment validation.

A successful sender-side get_payment response is useful diagnostic evidence, but the DropPay merchant backend must not depend on a buyer's browser or buyer-supplied sender response. The receiver-side get_invoice result is the verification source for this design.

Never grant access from:
- a browser success callback;
- a frontend status flag;
- a screenshot;
- a buyer-supplied payment hash alone;
- sender-side status supplied by the buyer.

## 7. Fiber states and DropPay application states

Do not mix Fiber RPC states with DropPay application states.

### Sender payment-session states

Observed/documented lifecycle values include:
- Created
- Inflight
- Success
- Failed

Created is not proof of payment.

### Receiver invoice states

For regular invoices, the normal lifecycle includes Open and Paid.

An unpaid invoice may also become Expired or Cancelled. Neither status
authorises fulfilment.

Hold invoices can have an intermediate Received state. Received must
not unlock a download.

For the current master-brief application states, a confirmed Cancelled
invoice should be represented as FAILED with an internal reason of
INVOICE_CANCELLED, unless both developers agree to add a separate
CANCELLED application state. Do not silently change the agreed state model.

The MVP uses regular invoices, not hold invoices.

### DropPay application states

Use the application states defined in the master brief:

- CREATED
- INVOICE_PENDING
- AWAITING_PAYMENT
- PROCESSING
- PAID_VERIFIED
- FAILED
- EXPIRED
- FULFILLED

Only PAID_VERIFIED or a subsequent valid fulfilment state may grant download access.

If the invoice has passed its expiry time, query the receiving node before finalising the application state. An unpaid invoice beyond expiry can become EXPIRED. Do not overwrite a verified Paid purchase with a later failed/expired status.

## 8. Purchase-to-invoice integrity and replay prevention

Database constraints and transactions must enforce:

- One purchase has one associated invoice.
- One payment hash can be associated with only one purchase.
- A payment for Product A cannot unlock Product B.
- The expected amount and currency are immutable after invoice creation.
- A purchase cannot be fulfilled twice.
- Repeated polling is safe.
- Concurrent verification attempts cannot produce duplicate fulfilment.
- A paid purchase cannot be downgraded by a late response.
- Unpaid, failed and expired purchases cannot obtain downloads.

Use a unique database constraint on payment_hash and an atomic conditional status transition when recording PAID_VERIFIED and FULFILLED.

Do not make an invoice-creation retry after an ambiguous RPC timeout without first reconciling the existing purchase attempt. The node may have created an invoice even if the application did not receive the response. The Fiber call itself has not been proven to support a DropPay idempotency key.

## 9. Proposed application endpoints

These endpoints already appear in the master brief. Request/response bodies are to be agreed by both developers.

- POST /api/products/:id/purchase
  Creates a purchase and Fiber invoice.

- GET /api/purchases/:id/status
  Returns the application purchase status after trusted backend verification.

- GET /api/purchases/:id/download
  Grants authorised access only after verified payment.

- GET /api/creator/sales
  Returns the creator's sales records.

The frontend must never call the privileged Fiber RPC directly.

The status endpoint should return the DropPay application status, not ask the browser to interpret raw Fiber internals.

## 10. Download authorisation

A download is permitted only after the backend has:
1. verified the receiver-side invoice status;
2. matched the payment to the correct purchase;
3. checked amount, currency and payee;
4. atomically marked the purchase PAID_VERIFIED;
5. confirmed the file belongs to the product in that purchase.

Use private storage and controlled or short-lived download access. Do not expose permanent public URLs or local storage paths.

Record download events. Repeated authorised downloads may be allowed according to the product policy, but they must not create duplicate sales or fulfilment records.

## 11. Error handling

The backend should distinguish at least:

- FIBER_UNAVAILABLE
- INVOICE_CREATION_FAILED
- INVOICE_CREATION_UNKNOWN
- INVOICE_NOT_FOUND
- PAYMENT_PENDING
- INVOICE_EXPIRED
- INVOICE_CANCELLED
- PAYMENT_AMOUNT_MISMATCH
- PAYMENT_CURRENCY_MISMATCH
- PAYMENT_PAYEE_MISMATCH
- PAYMENT_ALREADY_USED
- PURCHASE_ALREADY_FULFILLED
- DOWNLOAD_NOT_AUTHORIZED

A node outage must not mark a purchase Paid or Failed without trusted evidence. Return a recoverable status and retry verification safely.

For an ambiguous invoice-creation timeout, do not automatically create multiple invoices for the same purchase.

## 12. Required integration tests

Both developers must jointly demonstrate:

1. A new purchase creates one Fiber invoice.
2. The invoice is shown to the buyer.
3. A separate sender pays the invoice.
4. The receiver node reports Paid.
5. The correct purchase becomes PAID_VERIFIED.
6. The correct private file becomes downloadable.
7. An unpaid invoice cannot download.
8. An expired invoice cannot download.
9. A cancelled invoice cannot download.
9. A failed payment cannot download.
10. Incorrect amount is rejected.
11. Incorrect currency/asset is rejected.
12. Wrong payee identity is rejected.
13. One invoice cannot unlock a different product.
14. Repeated verification does not duplicate fulfilment.
15. Concurrent verification does not duplicate fulfilment.
16. A node outage is handled safely.
17. A download attempt without payment is rejected.

Every test needs actual output and an evidence location.

## 13. Deployment and unresolved integration decision

For local integration, Node 2 is the proposed demo creator's receiving node.

The backend must run somewhere that can securely access Node 2.

The current endpoint http://127.0.0.1:8237/ only works from the same machine/network namespace. It must not be copied unchanged into a separately hosted backend unless that backend shares the same network namespace.

Before deployment, both developers must agree where the receiving Fiber node will run and how the backend will reach it privately.

## 14. Scope boundaries

- First MVP asset: native CKB on testnet.
- First invoice currency: Fibt.
- First demonstrated creator: one creator configured to receive through Node 2.
- No UDT support until separately tested.
- No custom CKB application smart contract required for the MVP.
- No buyer bank-card payment support in the first release.
- No public exposure of privileged Fiber RPC credentials.
- No simulated payment may be represented as a real Fiber payment.

## 15. Official technical references

- Fiber public-node payment walkthrough:
  https://github.com/nervosnetwork/fiber/blob/develop/docs/public-nodes.md

- Fiber invoice protocol:
  https://github.com/nervosnetwork/fiber/blob/develop/docs/specs/payment-invoice.md

The test results in docs/evidence/fiber-testnet/ were produced using the team's actual Fiber 0.10.1 testnet nodes. The live node behaviour and saved RPC outputs are the implementation baseline.

## 16. Agreement checklist

Before backend integration is considered ready, both developers must agree on:

- [ ] Node 2 as the first demo creator's receiving node.
- [ ] Where the backend runs and how it reaches Node 2 securely.
- [ ] Native CKB testnet as the first supported asset.
- [ ] Invoice creation request and response mapping.
- [ ] Receiver-side get_invoice verification.
- [ ] Purchase and payment state mapping.
- [ ] Database uniqueness and atomic fulfilment rules.
- [ ] Error handling and retry behaviour.
- [ ] Download authorisation conditions.
- [ ] The API request/response contract.

This document is a proposed integration contract for team review. Any change must be agreed by both developers and recorded in the engineering log.
