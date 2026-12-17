#!/usr/bin/env python3
"""Verify a Fiber receiver invoice against expected purchase details.

Only a receiver-side get_invoice status of Paid can pass.
The script deliberately does not print or save the invoice address,
signature, or payment preimage.
"""

import argparse
import json
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class VerificationError(Exception):
    """Safe-to-display verification or RPC error."""


def normalise_hex(value):
    if not isinstance(value, str):
        return ""
    value = value.strip().lower()
    return value[2:] if value.startswith("0x") else value


def parse_amount(value):
    """Convert Fiber's hex-encoded amount or a decimal amount to shannons."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if not isinstance(value, str):
        return None

    value = value.strip()
    try:
        return int(value, 16) if value.lower().startswith("0x") else int(value, 10)
    except ValueError:
        return None


def extract_payee(invoice):
    data = invoice.get("data") or {}
    attrs = data.get("attrs") or []

    if not isinstance(attrs, list):
        return ""

    for item in attrs:
        if isinstance(item, dict) and "payee_public_key" in item:
            value = item["payee_public_key"]
            return value if isinstance(value, str) else ""

    return ""


def evaluate_invoice_result(
    result,
    expected_payment_hash,
    expected_amount_shannons,
    expected_currency,
    expected_payee_public_key,
):
    """Return sanitized checks. Never return the raw Fiber RPC response."""
    if not isinstance(result, dict):
        raise VerificationError("Fiber returned an invalid result object.")

    invoice = result.get("invoice")
    if not isinstance(invoice, dict):
        invoice = {}

    data = invoice.get("data")
    if not isinstance(data, dict):
        data = {}

    status = result.get("status")
    actual_hash = data.get("payment_hash")
    actual_amount = parse_amount(invoice.get("amount"))
    actual_currency = invoice.get("currency")
    actual_payee = extract_payee(invoice)

    checks = [
        {
            "check": "receiver_status_is_paid",
            "passed": status == "Paid",
            "expected": "Paid",
            "actual": status,
        },
        {
            "check": "payment_hash_matches",
            "passed": normalise_hex(actual_hash)
            == normalise_hex(expected_payment_hash),
            "expected": normalise_hex(expected_payment_hash),
            "actual": normalise_hex(actual_hash) or None,
        },
        {
            "check": "amount_matches",
            "passed": actual_amount == expected_amount_shannons,
            "expected_shannons": expected_amount_shannons,
            "actual_shannons": actual_amount,
        },
        {
            "check": "currency_matches",
            "passed": actual_currency == expected_currency,
            "expected": expected_currency,
            "actual": actual_currency,
        },
        {
            "check": "payee_matches",
            "passed": normalise_hex(actual_payee)
            == normalise_hex(expected_payee_public_key),
            "expected": normalise_hex(expected_payee_public_key),
            "actual": normalise_hex(actual_payee) or None,
        },
    ]

    return {
        "verified": all(check["passed"] for check in checks),
        "status": status,
        "payment_hash": normalise_hex(actual_hash) or None,
        "amount_shannons": actual_amount,
        "currency": actual_currency,
        "payee_public_key": normalise_hex(actual_payee) or None,
        "checks": checks,
    }


def get_invoice(rpc_url, payment_hash, timeout):
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "get_invoice",
        "params": [{"payment_hash": payment_hash}],
    }

    request = Request(
        rpc_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urlopen(request, timeout=timeout) as response:
            response_data = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise VerificationError(
            f"Fiber RPC returned HTTP status {exc.code}."
        ) from None
    except URLError:
        raise VerificationError(
            "Could not reach Fiber RPC. Check that Node 2 is running and the RPC URL is correct."
        ) from None
    except TimeoutError:
        raise VerificationError("Fiber RPC request timed out.") from None
    except json.JSONDecodeError:
        raise VerificationError("Fiber RPC returned invalid JSON.") from None

    if not isinstance(response_data, dict):
        raise VerificationError("Fiber RPC returned an invalid JSON-RPC response.")

    if response_data.get("error"):
        error = response_data["error"]
        code = error.get("code") if isinstance(error, dict) else None
        suffix = f" (code {code})" if code is not None else ""
        raise VerificationError(f"Fiber get_invoice returned an RPC error{suffix}.")

    result = response_data.get("result")
    if not isinstance(result, dict):
        raise VerificationError("Fiber response did not contain an invoice result.")

    return result


def main():
    parser = argparse.ArgumentParser(
        description="Verify a Fiber receiver invoice against expected purchase details."
    )
    parser.add_argument(
        "--rpc-url",
        default="http://127.0.0.1:8237/",
        help="Node 2 RPC endpoint (default: http://127.0.0.1:8237/)",
    )
    parser.add_argument("--payment-hash", required=True)
    parser.add_argument("--expected-amount-shannons", required=True, type=int)
    parser.add_argument("--expected-currency", required=True)
    parser.add_argument("--expected-payee-public-key", required=True)
    parser.add_argument("--timeout", type=float, default=10.0)
    args = parser.parse_args()

    try:
        if args.expected_amount_shannons <= 0:
            raise VerificationError("Expected amount must be greater than zero.")

        if len(normalise_hex(args.payment_hash)) != 64:
            raise VerificationError("Payment hash must contain 32 bytes of hex.")

        if len(normalise_hex(args.expected_payee_public_key)) != 66:
            raise VerificationError("Expected payee must be a compressed public key.")

        result = get_invoice(args.rpc_url, args.payment_hash, args.timeout)
        report = evaluate_invoice_result(
            result,
            args.payment_hash,
            args.expected_amount_shannons,
            args.expected_currency,
            args.expected_payee_public_key,
        )

        print(json.dumps(report, indent=2))
        return 0 if report["verified"] else 1

    except VerificationError as exc:
        print(json.dumps({"verified": False, "error": str(exc)}, indent=2))
        return 2


if __name__ == "__main__":
    sys.exit(main())
