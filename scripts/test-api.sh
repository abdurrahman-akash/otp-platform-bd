#!/bin/bash

# Simple test script for OTP API

API_URL="${API_URL:-http://localhost:3000}"
PHONE="${1:-01712345678}"

echo "🧪 Testing OTP Platform BD"
echo "=========================="
echo "API URL: $API_URL"
echo "Phone: $PHONE"
echo ""

# Test 1: Health Check
echo "1️⃣  Testing Health Check..."
HEALTH=$(curl -s "${API_URL}/health")
if [ $? -eq 0 ]; then
    echo "✅ Health check passed"
    echo "$HEALTH" | jq . 2>/dev/null || echo "$HEALTH"
else
    echo "❌ Health check failed"
    exit 1
fi

echo ""

# Test 2: Send OTP
echo "2️⃣  Sending OTP to $PHONE..."
SEND_RESPONSE=$(curl -s -X POST "${API_URL}/api/v1/otp/send" \
    -H "Content-Type: application/json" \
    -d "{\"phone\":\"$PHONE\"}")

if echo "$SEND_RESPONSE" | grep -q '"success":true'; then
    echo "✅ OTP sent successfully"
    echo "$SEND_RESPONSE" | jq . 2>/dev/null || echo "$SEND_RESPONSE"
else
    echo "❌ Failed to send OTP"
    echo "$SEND_RESPONSE" | jq . 2>/dev/null || echo "$SEND_RESPONSE"
    exit 1
fi

echo ""

# Test 3: Verify OTP
echo "3️⃣  Testing OTP Verification..."
echo "Enter the OTP you received: "
read OTP

if [ -z "$OTP" ]; then
    echo "⚠️  No OTP entered, skipping verification test"
    exit 0
fi

VERIFY_RESPONSE=$(curl -s -X POST "${API_URL}/api/v1/otp/verify" \
    -H "Content-Type: application/json" \
    -d "{\"phone\":\"$PHONE\",\"otp\":\"$OTP\"}")

if echo "$VERIFY_RESPONSE" | grep -q '"success":true'; then
    echo "✅ OTP verified successfully"
    echo "$VERIFY_RESPONSE" | jq . 2>/dev/null || echo "$VERIFY_RESPONSE"
else
    echo "❌ OTP verification failed"
    echo "$VERIFY_RESPONSE" | jq . 2>/dev/null || echo "$VERIFY_RESPONSE"
    exit 1
fi

echo ""
echo "=========================="
echo "✅ All tests completed!"
