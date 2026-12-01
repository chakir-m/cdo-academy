#!/usr/bin/env bash
# Send a sample Wazuh SSH brute-force alert to your Shuffle webhook.
# Usage: ./send_test_alert.sh <shuffle_webhook_url> [alert.json]
# Example: ./send_test_alert.sh http://192.168.44.70:3001/api/v1/hooks/webhook_1234abcd
set -euo pipefail
URL="${1:?give the Shuffle webhook URL}"
FILE="${2:-$(dirname "$0")/sample_wazuh_alert.json}"
curl -sS -X POST "$URL" -H 'Content-Type: application/json' --data-binary @"$FILE"
echo
echo "Sent $(basename "$FILE"). Open Shuffle > Workflows > your workflow > Runs to see the execution."
