# DropPay: Project Research and Engineering Report

**Prepared:** 19 December 2026  
**Project:** DropPay  
**Repository:** https://github.com/Jumcee/droppay  
**Current demonstration network:** CKB testnet / Fiber testnet

## 1. Project summary

DropPay is a storefront for Web3 educators, bootcamp communities and developers who sell downloadable learning resources. A creator publishes a product page and uploads a file. A buyer requests a Fiber invoice, pays from a Fiber wallet or node, and receives the download after the DropPay server confirms the invoice with its configured receiving Fiber node.

The part we wanted to prove was not simply that a buyer could send a payment. It was that the application could check the payment independently and use that result to control access to the purchased file. We demonstrated that flow once on CKB testnet, from a real Fiber payment through application confirmation to a successful download.

The current product is a testnet MVP. It is not a mainnet payment service, and it does not yet route or automatically pay funds to each creator.

## 2. Problem and early discovery

The initial target workflow is the sale of digital resources through developer communities, bootcamps and educator networks. Early discovery notes described a common manual process: a creator shares a resource in a Telegram or Discord group, checks a bank notification or payment screenshot, and then sends a Google Drive link or file manually.

That process creates several points of friction. A screenshot is not proof that money arrived. A seller may need to check a bank account before sending the resource. Links can also be forwarded after they are shared. DropPay focuses on the payment-confirmation and initial delivery steps; it does not claim to prevent a buyer from copying a file after downloading it.

A separate conversation with a junior smart-contract developer surfaced an adjacent workflow: funding a balance on a security platform before submitting a report, then waiting for the balance to be credited. That is a possible future payments use case, but it is not the target workflow implemented in this MVP.

These early conversations are qualitative signals, not a representative survey. We do not claim validated product-market fit or a reliable market-size estimate. The next research step is to speak with more active resource sellers, document how often they make sales, and test whether they would adopt a Fiber-based checkout.

## 3. Intended users and value proposition

The first intended users are:

- Nigerian Web3 educators and bootcamp leads selling guides, checklists or course resources.
- Developer communities and independent developers selling starter code, templates or technical learning materials.
- Buyers who want to pay and retrieve a digital resource without waiting for a seller to manually send a file.

The value proposition is a single checkout and delivery flow: the seller shares a product link, the buyer pays through Fiber, and DropPay checks the receiving node before unlocking the file. This replaces the seller's manual payment-check-and-send step for the tested flow.

## 4. Product workflow

1. A creator registers and manages products from a dashboard.
2. The creator uploads a downloadable file, sets its CKB-denominated testnet price and publishes the product.
3. A buyer visits the public product or storefront page and starts checkout.
4. The server creates a Fiber invoice through its configured receiving node and records the expected purchase terms.
5. The buyer pays the invoice using a Fiber wallet or node.
6. DropPay queries the receiving node for the invoice status. The server checks the returned invoice against the stored purchase details.
7. The download endpoint checks the purchase token and current purchase status before serving the file. Download events are recorded.

A browser message saying that payment succeeded is not accepted as proof. The application relies on the receiving node's invoice record.

## 5. How Fiber is used

The application uses Fiber JSON-RPC from the server side. It creates invoices with `new_invoice` and checks their status with `get_invoice`. The receiving-node RPC URL is configured through `FIBER_RPC_URL`; an optional bearer token can be supplied through `FIBER_RPC_TOKEN`. The client uses a 10-second request timeout.

The application also requires `FIBER_EXPECTED_PAYEE_PUBLIC_KEY`. When an invoice is created or checked, the purchase code validates the payment hash, currency, expected amount and payee identity. It rejects missing or ambiguous payee attributes, a mismatched receiver key and an unexpected UDT asset attribute. The current product database restricts the selected asset to CKB.

The demonstrated network is CKB testnet and the invoice currency is `Fibt`. No mainnet payment or real-money transaction is claimed.

## 6. Application architecture

The product is implemented as a Next.js application with server-side API routes for authentication, products, storefronts, purchase creation, purchase status, claims, downloads and creator sales.

The application stores users, products and purchases in SQLite. Product files are stored under the configured data directory. When a purchase is created, the database records the creator, product and expected payment details, and snapshots the product's file key and filename so a later product edit cannot silently change the file associated with that purchase.

The purchases table has unique constraints on the Fiber payment hash and invoice address. Purchase status moves through states including `CREATED`, `INVOICE_PENDING`, `AWAITING_PAYMENT`, `PROCESSING`, `PAID_VERIFIED`, `FULFILLED`, `FAILED` and `EXPIRED`.

The receiving-node check is performed in `lib/purchases.js`. A purchase is moved to `PAID_VERIFIED` only after the returned invoice matches the stored payment hash, currency, amount, payee and asset expectations and the receiver reports `Paid`. `Received` remains a processing state. Cancelled and expired invoices do not unlock the purchase. Conditional database updates prevent a later non-paid response from downgrading a purchase already marked paid.

The download route checks the purchase token, refreshes the purchase status, records download events and only marks fulfilment from the verified-paid state. The access token is stored as a hash rather than in plaintext.

## 7. Engineering and test evidence

### Fiber testnet payments

Two separate 1 CKB payments were completed between the team's local Fiber testnet nodes. For both payments, the sender's `get_payment` result was `Success` and the receiver's `get_invoice` result was `Paid`. The payment hashes and balance records are documented in `docs/evidence/fiber-testnet/`.

The team also checked invoice parsing, invoice expiry, invoice cancellation, incorrect expected amounts, unknown invoice lookups and an unreachable RPC endpoint. The standalone verifier's current Python test suite contains 10 tests.

### Complete purchase flow

On 16 December 2026, a buyer made a 1 CKB `Fibt` payment. Node 1 reported `Success`; Node 2 reported `Paid`; the DropPay purchase page displayed confirmation; and the buyer downloaded the exact file uploaded by the creator. The payment hash is recorded in the engineering log and the Fiber evidence README.

### Application regression tests

The current application E2E suite contains 24 scenarios using the repository's fake Fiber RPC harness. They cover invoice mismatches, missing or duplicate payees, unpaid and processing states, browser attempts to claim payment, purchase separation, access credentials, expiry and cancellation, and receiving-node outage/recovery behaviour. These tests exercise application handling; they are not 24 additional live Fiber payments.

An earlier combined application branch was reported to have passed `npm run build`, TypeScript checks and `git diff --check`. The build emitted a non-fatal filesystem-tracing warning associated with `lib/db.js`. These checks have not yet been rerun against the new repository's current main branch. The 24 Node end-to-end tests and 10 Python Fiber verifier tests passed locally before the validation fix was merged.

The detailed chronological record and individual evidence descriptions are in `docs/ENGINEERING_LOG.md` and `docs/evidence/fiber-testnet/README.md`.

## 8. Security and reliability decisions

The implementation includes several safeguards relevant to the payment-to-download flow:

- Payment status is read from the receiving Fiber node, not trusted from the buyer's browser.
- Invoice payment hash, amount, currency, configured payee and CKB asset terms are checked.
- A unique payment hash and invoice address cannot be assigned to multiple purchase records.
- A buyer must present the purchase token to access purchase status and downloads.
- The public product response does not expose the downloadable file details.
- The download route is rate-limited and download events are recorded.
- Write requests are checked for cross-origin requests, and creator routes require a session.
- The test evidence omits payment preimages, full signed invoice strings and private credentials.

These are application safeguards, not a claim that the system has undergone an independent security audit. More production testing is needed, including deployment configuration review, backup and restore testing, load testing, monitoring and review of the server's storage and secret-management arrangements.

## 9. Current limitations

**One receiving node:** The current application is configured to use a central receiving Fiber node. Creator accounts and sales records are separate in the application, but this does not mean each creator receives payment directly. Automatic creator payouts and creator-specific receiver routing are not implemented.

**Testnet only:** The demonstrated flow uses CKB testnet and `Fibt`. Mainnet support and live commercial settlement are not claimed.

**File redistribution:** DropPay controls initial access to the download. It cannot stop a buyer from copying or sharing a file after downloading it.

**Deployment and persistence:** The application uses SQLite and local file storage under its data directory. A hosted deployment must use persistent storage for both the database and uploaded files, or move those components to suitable managed services. The receiving Fiber RPC must remain server-side and must not be exposed as a public unauthenticated endpoint.

**Validation of demand:** Early qualitative conversations have helped define the problem, but the team has not established a representative market size, repeat usage, willingness to pay or product-market fit.

**Public demo status:** The real purchase was demonstrated locally with two local Fiber nodes. A public hosted interface and the final demo video must be verified and added to the submission materials separately. This report does not claim that a public website is already connected to the local receiving node.

## 10. Business model hypothesis

A transaction fee on completed sales is a possible business model because revenue would be linked to successful creator sales. The MVP does not yet implement automatic creator payouts or a platform commission, so no fee rate or revenue forecast should be presented as current product behaviour.

Before setting a rate, the team needs to test creator willingness to pay, typical product prices, sales frequency, payment costs and the operational cost of maintaining the receiving infrastructure. The first commercial milestone should be a small creator pilot with clearly disclosed settlement arrangements.

## 11. Team contributions

- **Jumcee:** Fiber node setup, CKB/Fiber testnet payments, receiving-node verification work, payment integration checks, regression review and evidence documentation.
- **Dianga Michael:** Full-stack application development, storefront and dashboard experience, checkout interface and application integration.
- **Joint work:** Product scope, integration decisions, end-to-end verification and preparation of the hackathon demonstration.

## 12. Next engineering steps

1. PR #1, restoring Fiber receiver validation and regression coverage, was merged into the new repository's main branch on December 19, 2026. The validation fix is included in the current main history.
2. Verify the public hosted interface and record the exact URL. Ensure the hosting environment persists both the database and uploaded files.
3. Record a short demo that clearly distinguishes the public interface from the local Fiber testnet payment demonstration, and shows the receiving-node confirmation and resulting download.
4. Run a small pilot with target creators and document actual onboarding, sales, repeat usage and feedback.
5. Design and test creator settlement and payout accounting before presenting DropPay as a multi-creator payment marketplace.
6. Add production monitoring, backup and restore tests, operational alerts and an independent security review before handling real funds.

## 13. Submission evidence checklist

Before final submission, add or verify:

- Public hosted demo URL: **to be added after deployment is verified**.
- Demo video URL: **to be added after the final recording is reviewed**.
- GitHub repository: https://github.com/Jumcee/droppay
- Fiber testnet evidence: `docs/evidence/fiber-testnet/`.
- Engineering history: `docs/ENGINEERING_LOG.md`.

Do not mark a deployment or video item complete until the team has opened and checked the actual link.
