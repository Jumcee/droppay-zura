# DropPay

**Sell digital resources. Get paid over Fiber.**

DropPay is a digital storefront for Web3 educators, developers, and independent creators who want to sell downloadable resources such as guides, checklists, templates, and starter code.

A creator publishes a product and sets its price in CKB. A buyer opens the product link, receives a Fiber invoice, and pays through the Fiber Network. DropPay checks the payment with its receiving Fiber node and unlocks the purchased file only after the payment is confirmed.

The goal is to make selling digital resources in the CKB ecosystem straightforward. Creators should not have to verify payment screenshots manually or send files to buyers one by one.

DropPay is currently a CKB testnet prototype. Payments go to a single DropPay-controlled receiving node. Automatic creator payouts are not implemented.

## How it works

1. **Create a store:** A creator registers and publishes a downloadable product with a CKB price.
2. **Share a product link:** Buyers can view published products without creating a DropPay account.
3. **Create an invoice:** The buyer selects **Buy with Fiber**, and DropPay creates an invoice for that purchase.
4. **Pay through Fiber:** The buyer pays the invoice using a Fiber wallet or sending node.
5. **Verify the payment:** The server checks the invoice against the receiving Fiber node. A browser request cannot mark a purchase as paid.
6. **Unlock the file:** After verification, the buyer receives access to the file associated with that specific purchase.

## Current status

| Area | Status |
| --- | --- |
| Payment between two local Fiber testnet nodes | Verified, 15 Dec 2026. Evidence: `docs/evidence/fiber-testnet/` |
| Storefront, creator accounts, product publishing and checkout | Implemented |
| Server-side invoice verification and protected downloads | Implemented |
| Automated end-to-end tests | 24 checks passing against a simulated Fiber node |
| App connected to a real receiving Fiber node | Manually verified on CKB testnet, 20 Dec 2026 |
| Complete buyer journey | Real testnet payment confirmed and purchased file downloaded on a phone, 20 Dec 2026 |
| Public demo access | Tested through a temporary HTTPS tunnel; not a permanent deployment |
| Automatic creator payouts, RUSD/other assets and on-chain purchase receipts | Not implemented |

The live testnet walkthrough and automated test suite demonstrate different things. The live walkthrough verified an actual payment against a Fiber testnet node. The automated suite exercises payment and access-control cases using a simulated node.

## Technology

- **Next.js** for the web application and server-side routes.
- **SQLite** for application data and purchase records.
- **Fiber Network** for CKB testnet invoices and payments.
- **Fiber JSON-RPC** for communication with the receiving node.

## Run locally

### Requirements

- Node.js 22.13 or newer.
- npm.
- A Fiber testnet receiving node.
- A separate Fiber testnet sending node to make a test payment.

### Configure the application

```bash
git clone https://github.com/Jumcee/droppay-zura.git
cd droppay-zura
npm ci
cp .env.example .env.local
```

Edit `.env.local` and configure the receiving node:

```env
FIBER_RPC_URL=http://127.0.0.1:8237/
FIBER_RPC_TOKEN=
FIBER_CURRENCY=Fibt
FIBER_EXPECTED_PAYEE_PUBLIC_KEY=<compressed receiving-node public key>

APP_BASE_URL=http://localhost:3000
DATA_DIR=./data
INVOICE_EXPIRY_SECONDS=3600
```

`FIBER_EXPECTED_PAYEE_PUBLIC_KEY` must be the compressed public key of the receiving Fiber node. Set `FIBER_RPC_TOKEN` only if the receiving node requires RPC authentication.

Keep Fiber RPC endpoints private. Do not expose the receiving or sending node RPC ports through a public tunnel.

### Build and start

```bash
npm run build
npm start
```

Open the application at `http://localhost:3000`.

Check the health endpoint:

```bash
curl http://localhost:3000/api/health
```

The database and Fiber connection should both report `true`.

### Make a real testnet payment

1. Start the receiving Fiber node and the sending Fiber node.
2. Register a creator account and publish a product with a small CKB testnet price.
3. Open the product page and select **Buy with Fiber**.
4. Copy the generated invoice.
5. Pay the invoice from the sending node. For the local sender endpoint used in the test setup:

   ```bash
   fnn-cli --url http://127.0.0.1:8227 payment send_payment --invoice "<invoice>"
   ```

6. Allow DropPay to check the invoice against the receiving node.
7. Confirm that the purchase is verified and the protected download becomes available.

Use an amount appropriate for the available testnet channel capacity. CKB testnet assets are for testing and do not represent real monetary value.

## Run without a Fiber node

A simulated Fiber service is available for local interface and checkout development. It does not move real funds and must not be presented as proof of a real Fiber payment.

In `.env.local`, set:

```env
FIBER_RPC_URL=http://127.0.0.1:8299
```

Start the simulator in one terminal:

```bash
npm run fake-fiber
```

Start the application in another terminal:

```bash
npm run dev
```

Simulated invoices are marked as simulated, and the checkout displays a warning.

## Tests

Run:

```bash
npm run build
npm test
```

The end-to-end suite currently contains 24 checks covering registration, product publishing, invoice validation, unpaid downloads, payment verification, purchase isolation, expired and cancelled invoices, replay handling, and Fiber node outages.

These automated tests use a simulated Fiber node. They do not replace the separate live testnet payment walkthrough described above.

## Demo and deployment

The complete testnet buyer journey was demonstrated on 20 Dec 2026. A buyer opened a public product page on a phone, received an invoice, made a real CKB testnet payment, and downloaded the purchased file after DropPay verified the payment.

The public demonstration used a temporary Cloudflare HTTPS tunnel. This made the locally running application reachable over the internet, but it is not permanent hosting. The address can change, and the demo becomes unavailable when the application or tunnel stops.

For the public demo, start the application on port 3100 with `npm start -- -p 3100`. Then expose only its web port using `cloudflared tunnel --url http://localhost:3100`.

Set `APP_BASE_URL` in `.env.local` to the HTTPS address printed by Cloudflare, then restart the application. Keep the application and receiving Fiber node running.

Never expose Fiber RPC ports publicly. For a more durable deployment, use a host that can keep the application and receiving node running and provides persistent storage for the SQLite database and uploaded files.

## How payment verification works

Payment verification is handled by the server, not by the buyer's browser.

The `refreshPurchase` flow in `lib/purchases.js` queries the receiving Fiber node using `get_invoice`. A purchase is unlocked only after the invoice is reported as `Paid` and the expected payment details match, including the payment hash, currency, amount, and configured receiving payee.

An invoice cannot be reused for multiple purchases. Each purchase has its own access key, and the download endpoint checks the purchase's verified state before serving its file.

A `Received` invoice remains in processing and does not unlock the download. Expired, cancelled, incorrectly paid, or otherwise invalid invoices remain locked. A purchase already verified as paid cannot be downgraded by a later status update.

## Known limitations

- **Single receiving node:** Payments go to the DropPay receiving node. DropPay therefore controls the initial receipt of creator funds.
- **No automatic creator payouts:** Automatic splits, withdrawals, and creator settlement are not implemented.
- **CKB testnet prototype:** RUSD, other assets, and on-chain purchase receipts are not implemented.
- **Account recovery:** Email verification and password reset are not implemented.
- **Rate limiting:** Current rate limits are held in application memory.
- **Persistent storage:** Back up the configured `DATA_DIR`, which contains application data and uploaded files.

## Contributors

The repository preserves development history and contributions from:

- **Jumcee** - https://github.com/Jumcee
- **diangamichael** - https://github.com/diangamichael
