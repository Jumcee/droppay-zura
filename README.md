# DropPay

Fiber-powered digital commerce for Web3 creators (CKB testnet).

## Status
| Item | State |
| --- | --- |
| Fiber payment between two local testnet nodes | Done, 15 Dec 2026 (`docs/evidence/fiber-testnet/`) |
| Storefront, checkout, verification, protected download | Built; automated tests pass against a **simulated** node |
| The app against the real receiving node | **Not yet tested** |
| Public deployment | Not done |
| Creator payouts, RUSD/other assets, on-chain receipts | Not built |

All payments go to the single DropPay receiving node, so DropPay holds creators' funds.

## Run against the real node
Needs Node.js 22.13 or newer.

1. Start Fiber Node 2 (receiver, RPC on 8237) and Node 1 (sender, RPC on 8227).
2. `cp .env.example .env.local`
3. `npm ci && npm run build && npm start`
4. Open http://localhost:3000/api/health. It should show `"fiber": true`.
5. Register, publish a product priced at 1 CKB, click **Buy with Fiber**, copy the invoice.
6. Pay from Node 1: `fnn-cli --url http://127.0.0.1:8227 payment send_payment --invoice <invoice>`
   (check the flags with your `fnn-cli --help`, or call the `send_payment` RPC directly).
7. The page should change to **Payment confirmed** and offer the download.

Inbound capacity is limited: Node 2's channel showed 149 CKB on the relay's side, so keep prices small.

## Try it without a node (simulated, no money moves)
Set `FIBER_RPC_URL=http://127.0.0.1:8299` in `.env.local`, run `npm run fake-fiber` in one terminal and
`npm run dev` in another. Invoices start with `SIMULATED` and the checkout shows a warning.
**Never record the demo video this way.**

## Tests
`npm run build && npm test` (17 end-to-end checks: unpaid access, wrong amount, expiry, replay, node outage and more).

## Deploy
The quickest route: run the app on the same machine as Node 2 and publish **only port 3000** through an HTTPS
tunnel, for example `cloudflared tunnel --url http://localhost:3000`. Set `APP_BASE_URL` to the https address and restart.
Never expose the Fiber RPC ports. The machine must stay on for the whole judging period.
A VPS running both is sturdier. Serverless hosts will not work as is: the database and files need a persistent disk.

## How payment verification works
`lib/purchases.js` `refreshPurchase` is the only code that marks a purchase paid. It calls `get_invoice` on the
receiving node and requires status `Paid` with matching payment hash, currency and amount, and no token script.
Database uniqueness stops an invoice serving two purchases. Buyers hold a private per-purchase key.

## Known limits
No email verification or password reset. Rate limits are in memory. Back up `DATA_DIR`.
