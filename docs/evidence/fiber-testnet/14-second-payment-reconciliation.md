# Second Fiber Testnet Payment: Reconciliation

Date: 2026-12-16
Fiber version: 0.10.1
Network: CKB testnet
Payment amount: 1 CKB
Invoice currency: Fibt

## Payment identity

Payment hash:
0xcd053ad7f35b299a72681716caef5d7981e707dbeb7c3e110851f2a3638a0db9

Invoice description: DropPay second test payment

Receiver: Node 2
Receiver public key:
03bf817ed13e28ba7d553c3bfc8218dde2af573677b8001779cb2a8540592c89b3

Sender: Node 1

## Sender-side verification

RPC method: get_payment
Result: Success
Reported fee: 0x30da4 = 200100 shannons = 0.002001 CKB
Failure detail: null

The payment preimage is deliberately excluded from the archived evidence.

## Receiver-side verification

RPC method: get_invoice
Result: Paid

The receiver's invoice payment hash matches the sender's payment hash.
The invoice amount is 0x5f5e100 = 100000000 shannons = 1 CKB.
The invoice currency is Fibt.

The full invoice address and signature are excluded from the archived result.

## Channel balance reconciliation

### Node 1: sender channel

Before:
- Local: 398.997999 CKB
- Remote: 151.002001 CKB
- Total: 550 CKB

After:
- Local: 397.995998 CKB
- Remote: 152.004002 CKB
- Total: 550 CKB

Changes:
- Local: -1.002001 CKB
- Remote: +1.002001 CKB

The local decrease equals the 1 CKB payment plus the reported 0.002001 CKB fee.

### Node 2: receiver channel

Before:
- Local: 401 CKB
- Remote: 149 CKB
- Total: 550 CKB

After:
- Local: 402 CKB
- Remote: 148 CKB
- Total: 550 CKB

Changes:
- Local: +1 CKB
- Remote: -1 CKB

The receiver's local balance increased by exactly the invoice amount.

## Automated checks

The evidence verification command passed all seven payment checks:

1. Sender status is Success.
2. Receiver status is Paid.
3. Sender payment hash matches the expected hash.
4. Receiver payment hash matches the expected hash.
5. Invoice amount is 1 CKB.
6. Sender evidence excludes the payment preimage.
7. Receiver evidence excludes the invoice address and signature.

Both channels also retained ChannelReady status, remained enabled and retained their 550 CKB total capacity.

## Conclusion

PASS: A second independent 1 CKB Fiber testnet payment was completed.

The sender and receiver independently confirmed the same invoice payment. The channel balance changes are consistent with the amount and reported routing fee.

The exact hop-by-hop route was not independently captured. These tests establish successful Fiber payment functionality, not production reliability or a completed DropPay application.

## Evidence locations

- 08-node1-before-second-payment.json
- 09-node2-before-second-payment.json
- 10-node1-after-second-payment.json
- 11-node2-after-second-payment.json
- 12-second-sender-payment.json
- 13-second-receiver-invoice.json
