# Fiber Payment Balance Reconciliation

Date: 2026-12-15
Network: CKB testnet
Payment: 1 CKB
Payment hash: 0xae80d1f1d526305a4cb35625d43b292c30bc5aeb7a1e4def4339da364fe18f57

## Before payment

The earlier terminal RPC outputs recorded:

- Node 1: 400 CKB local, 150 CKB remote.
- Node 2: 400 CKB local, 150 CKB remote.
- Each channel had 550 CKB total capacity.

These pre-payment values were observed in terminal output but were not saved as separate raw JSON snapshots.

## After payment

Values below come from the archived channel RPC responses:

- Node 1: 398.997999 CKB local, 151.002001 CKB remote.
- Node 2: 401 CKB local, 149 CKB remote.
- Each channel still has 550 CKB total capacity.

## Reconciliation

Node 1 local balance decreased by 1.002001 CKB.
This equals the 1 CKB invoice amount plus the reported 0.002001 CKB routing fee.

Node 2 local balance increased by 1 CKB.
This matches the invoice amount.

The remote balances changed by the corresponding amounts.

## Conclusion

The channel balance changes are consistent with the successful 1 CKB payment and reported routing fee.

The sender RPC returned Success.
The receiver RPC returned Paid.
Both records have the same payment hash.

These results strengthen the evidence that payment travelled through the two relay-connected channel legs. An explicit hop-by-hop route trace was not captured, so the exact intermediate route is not claimed as independently verified.

## Verification correction

An earlier evidence verification script incorrectly expected pre-payment balances of 400/150 CKB in the post-payment snapshots. Those four failures were caused by the incorrect expectation, not by payment failure.

The correct post-payment balances are documented above.
