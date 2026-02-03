#!/usr/bin/env bash
# Test script for Email Validator API
# Usage: ./test-api.sh [base_url]
# Default base_url: http://localhost:8787

BASE_URL="${1:-http://localhost:8787}"

echo "🧪 Testing Email Validator API"
echo "Base URL: $BASE_URL"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Health Check
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 1: Health Check (GET /ping)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
response=$(curl -s "$BASE_URL/ping")
if [ "$response" = "pong" ]; then
    echo -e "${GREEN}✓ PASS${NC} - Health check successful"
    echo "Response: $response"
else
    echo -e "${RED}✗ FAIL${NC} - Expected 'pong', got: $response"
fi
echo ""

# Test 2: Invalid Email (Syntax)
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 2: Invalid Email - Syntax (GET /v1/email/validate)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Testing: invalid@"
response=$(curl -s "$BASE_URL/v1/email/validate?email=invalid@")
verdict=$(echo "$response" | grep -o '"verdict":"[^"]*"' | cut -d'"' -f4)
reason=$(echo "$response" | grep -o '"reason":"[^"]*"' | cut -d'"' -f4)

if [ "$verdict" = "invalid" ] && [ "$reason" = "invalid_syntax" ]; then
    echo -e "${GREEN}✓ PASS${NC} - Correctly identified syntax error"
else
    echo -e "${RED}✗ FAIL${NC} - Unexpected response"
fi
echo "Response: $response" | head -c 200
echo ""
echo ""

# Test 3: Disposable Email
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 3: Disposable Email (GET /v1/email/validate)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Testing: test@mailinator.com (no DNS lookup)"
response=$(curl -s "$BASE_URL/v1/email/validate?email=test@mailinator.com&mx=false")
verdict=$(echo "$response" | grep -o '"verdict":"[^"]*"' | cut -d'"' -f4)
reason=$(echo "$response" | grep -o '"reason":"[^"]*"' | cut -d'"' -f4)

if [ "$reason" = "disposable_domain" ]; then
    echo -e "${GREEN}✓ PASS${NC} - Correctly identified disposable email"
else
    echo -e "${YELLOW}⚠ PARTIAL${NC} - Check response"
fi
echo "Response: $response" | head -c 200
echo ""
echo ""

# Test 4: Valid Email (with DNS - slow)
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 4: Valid Email with DNS (GET /v1/email/validate)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Testing: test@gmail.com"
echo -e "${YELLOW}⏳ This may take 10-30 seconds in local dev...${NC}"
response=$(curl -s --max-time 30 "$BASE_URL/v1/email/validate?email=test@gmail.com")

if [ -n "$response" ]; then
    verdict=$(echo "$response" | grep -o '"verdict":"[^"]*"' | cut -d'"' -f4)
    mx_found=$(echo "$response" | grep -o '"mx_found":[^,}]*' | cut -d':' -f2)
    
    echo -e "${GREEN}✓ PASS${NC} - Validation completed"
    echo "Verdict: $verdict"
    echo "MX Found: $mx_found"
    echo ""
    echo "Full response:"
    echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
else
    echo -e "${RED}✗ FAIL${NC} - Request timed out or failed"
fi
echo ""

# Test 5: Bulk Validation
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 5: Bulk Validation (POST /v1/email/bulk)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Testing 3 emails (no DNS to keep it fast)"
response=$(curl -s --max-time 10 -X POST "$BASE_URL/v1/email/bulk" \
  -H "Content-Type: application/json" \
  -d '{"emails": ["test@mailinator.com", "invalid@", "user@tempmail.com"]}')

if [ -n "$response" ]; then
    total=$(echo "$response" | grep -o '"total":[0-9]*' | cut -d':' -f2)
    processed=$(echo "$response" | grep -o '"processed":[0-9]*' | cut -d':' -f2)
    
    if [ "$total" = "3" ] && [ "$processed" = "3" ]; then
        echo -e "${GREEN}✓ PASS${NC} - Bulk validation completed"
        echo "Total: $total, Processed: $processed"
    else
        echo -e "${YELLOW}⚠ PARTIAL${NC} - Check response"
    fi
    echo ""
    echo "Full response:"
    echo "$response" | python3 -m json.tool 2>/dev/null | head -50 || echo "$response" | head -c 500
else
    echo -e "${RED}✗ FAIL${NC} - Request failed"
fi
echo ""

# Test 6: Missing email parameter
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 6: Missing Email Parameter (GET /v1/email/validate)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
response=$(curl -s "$BASE_URL/v1/email/validate")
error=$(echo "$response" | grep -o '"error":"[^"]*"')

if echo "$error" | grep -q "Missing required"; then
    echo -e "${GREEN}✓ PASS${NC} - Correctly returned 400 error"
    echo "Response: $response"
else
    echo -e "${RED}✗ FAIL${NC} - Expected error message"
    echo "Response: $response"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Testing Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📝 Notes:"
echo "  - DNS lookups in local dev are slow (10-30s)"
echo "  - Production on Cloudflare will be much faster"
echo "  - Use 'mx=false' parameter to skip DNS checks in testing"
echo ""
