import io
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

SCRIPT_DIR = Path(__file__).resolve().parents[2] / "scripts" / "fiber"
sys.path.insert(0, str(SCRIPT_DIR))

from verify_invoice import (  # noqa: E402
    VerificationError,
    evaluate_invoice_result,
    get_invoice,
)


PAYMENT_HASH = "0x" + ("a" * 64)
PAYEE = "02" + ("b" * 64)
AMOUNT = 100_000_000
CURRENCY = "Fibt"


def paid_invoice():
    return {
        "status": "Paid",
        "invoice": {
            "currency": CURRENCY,
            "amount": "0x5f5e100",
            "data": {
                "payment_hash": PAYMENT_HASH,
                "attrs": [
                    {"payee_public_key": PAYEE},
                    {"description": "unit test invoice"},
                ],
            },
            # These fields must not appear in the verifier's report.
            "signature": "test-signature-not-for-output",
        },
        "invoice_address": "test-invoice-address-not-for-output",
    }


class VerifyInvoiceTests(unittest.TestCase):
    def verify(self, result):
        return evaluate_invoice_result(
            result,
            PAYMENT_HASH,
            AMOUNT,
            CURRENCY,
            PAYEE,
        )

    def test_correct_paid_invoice_passes(self):
        report = self.verify(paid_invoice())
        self.assertTrue(report["verified"])
        self.assertEqual(len(report["checks"]), 5)
        self.assertTrue(all(item["passed"] for item in report["checks"]))

    def test_open_invoice_is_rejected(self):
        result = paid_invoice()
        result["status"] = "Open"
        self.assertFalse(self.verify(result)["verified"])

    def test_received_invoice_is_rejected(self):
        result = paid_invoice()
        result["status"] = "Received"
        self.assertFalse(self.verify(result)["verified"])

    def test_wrong_payment_hash_is_rejected(self):
        result = paid_invoice()
        result["invoice"]["data"]["payment_hash"] = "0x" + ("c" * 64)
        self.assertFalse(self.verify(result)["verified"])

    def test_wrong_amount_is_rejected(self):
        result = paid_invoice()
        result["invoice"]["amount"] = "0x5f5e101"
        self.assertFalse(self.verify(result)["verified"])

    def test_wrong_currency_is_rejected(self):
        result = paid_invoice()
        result["invoice"]["currency"] = "WrongCurrency"
        self.assertFalse(self.verify(result)["verified"])

    def test_wrong_payee_is_rejected(self):
        result = paid_invoice()
        result["invoice"]["data"]["attrs"][0]["payee_public_key"] = (
            "03" + ("c" * 64)
        )
        self.assertFalse(self.verify(result)["verified"])

    def test_sanitized_report_excludes_sensitive_fields(self):
        report = self.verify(paid_invoice())
        rendered = str(report).lower()
        self.assertNotIn("invoice_address", rendered)
        self.assertNotIn("signature", rendered)
        self.assertNotIn("payment_preimage", rendered)
        self.assertNotIn("test-invoice-address", rendered)
        self.assertNotIn("test-signature", rendered)


    @patch("verify_invoice.urlopen")
    def test_unknown_invoice_rpc_error_is_sanitized(self, mock_urlopen):
        rpc_error = {
            "jsonrpc": "2.0",
            "id": 1,
            "error": {
                "code": -32000,
                "message": "Invoice not found: private detail",
            },
        }
        mock_urlopen.return_value = io.BytesIO(
            json.dumps(rpc_error).encode("utf-8")
        )

        with self.assertRaises(VerificationError) as raised:
            get_invoice(
                "http://127.0.0.1:8237/",
                "0x" + ("0" * 64),
                2,
            )

        self.assertEqual(
            str(raised.exception),
            "Fiber get_invoice returned an RPC error (code -32000).",
        )
        self.assertNotIn("private detail", str(raised.exception))

    @patch("verify_invoice.urlopen")
    def test_unreachable_rpc_returns_safe_error(self, mock_urlopen):
        mock_urlopen.side_effect = URLError("private connection detail")

        with self.assertRaises(VerificationError) as raised:
            get_invoice(
                "http://127.0.0.1:1/",
                PAYMENT_HASH,
                2,
            )

        self.assertEqual(
            str(raised.exception),
            "Could not reach Fiber RPC. Check that Node 2 is running "
            "and the RPC URL is correct.",
        )
        self.assertNotIn("private connection detail", str(raised.exception))


if __name__ == "__main__":
    unittest.main()
