#!/bin/bash

# Health check script
# Checks if all services are running properly

API_URL="${API_URL:-http://localhost:3000}"
MONGODB_URI="${MONGODB_URI:-mongodb://localhost:27017}"
REDIS_HOST="${REDIS_HOST:-localhost}"
REDIS_PORT="${REDIS_PORT:-6379}"

echo "🏥 OTP Platform BD - Health Check"
echo "=================================="
echo ""

# Check API Server
echo "Checking API Server..."
if curl -s "${API_URL}/health" > /dev/null; then
    echo "✅ API Server is running"
    curl -s "${API_URL}/health" | jq .
else
    echo "❌ API Server is not responding"
fi

echo ""

# Check MongoDB
echo "Checking MongoDB..."
if mongosh "${MONGODB_URI}" --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; then
    echo "✅ MongoDB is running"
else
    echo "❌ MongoDB is not reachable"
fi

echo ""

# Check Redis
echo "Checking Redis..."
if redis-cli -h "${REDIS_HOST}" -p "${REDIS_PORT}" ping > /dev/null 2>&1; then
    echo "✅ Redis is running"
else
    echo "❌ Redis is not reachable"
fi

echo ""

# Check Queue Stats
echo "Checking Queue Statistics..."
if curl -s "${API_URL}/api/v1/otp/stats" > /dev/null; then
    echo "✅ Queue is accessible"
    curl -s "${API_URL}/api/v1/otp/stats" | jq .
else
    echo "❌ Queue stats not available"
fi

echo ""
echo "=================================="
echo "Health check complete!"
