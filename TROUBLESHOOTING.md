# 🔧 Troubleshooting: RapidAPI 403 Forbidden

## The Problem

You were getting **403 Forbidden** when calling your API through RapidAPI:
```bash
curl --request GET \
  --url 'https://email-validation-deliverability-api1.p.rapidapi.com/v1/email/validate?email=test@gmail.com' \
  --header 'X-RapidAPI-Host: email-validation-deliverability-api1.p.rapidapi.com' \
  --header 'X-RapidAPI-Key: YOUR_KEY'
# Returns: 403 Forbidden
```

## Root Cause

Your Cloudflare Worker has **strict security enabled** that requires:
1. ✅ Request must come from RapidAPI IP addresses
2. ✅ Request must include `X-RapidAPI-Proxy-Secret` header

**BUT**: RapidAPI doesn't automatically add your proxy secret header unless you configure it!

## The Solution

You have **two options**:

---

### Option 1: Keep Security Disabled (Current - Testing Mode) ⚠️

**Status**: Currently deployed with security OFF

**Pros**:
- ✅ Works immediately with RapidAPI
- ✅ Easy to test
- ✅ No additional configuration needed

**Cons**:
- ❌ Anyone can call your API directly (bypass RapidAPI billing)
- ❌ No protection from abuse
- ❌ Can't track users properly

**Current Config** (in `wrangler.toml`):
```toml
[vars]
STRICT_RAPIDAPI_AUTH = "false"
RAPIDAPI_IP_WHITELIST = "false"
```

---

### Option 2: Enable Security (Recommended for Production) 🔒

**Why**: Prevents users from bypassing RapidAPI and calling your API directly (no payment!)

#### Step-by-Step Setup in RapidAPI:

**1. Configure Custom Headers in RapidAPI Dashboard**

Go to your API settings in RapidAPI Provider Dashboard:

1. Navigate to: **API Settings → Transformations → Headers**
2. Add a **Custom Header**:
   - **Header Name**: `X-RapidAPI-Proxy-Secret`
   - **Header Value**: `59478320-00dc-11f1-8bb3-8124039e2126`
   - **Apply to**: All endpoints
   - **Direction**: Request (to your server)

This tells RapidAPI: "Add this header to every request you forward to my worker"

**2. Verify RapidAPI Base URL**

Make sure your base URL in RapidAPI is set correctly:
```
https://email-validator.jainhinanshu124.workers.dev
```

**3. Re-enable Security in Your Worker**

Update `wrangler.toml`:
```toml
[vars]
ENVIRONMENT = "production"
STRICT_RAPIDAPI_AUTH = "true"      # Enable security
RAPIDAPI_IP_WHITELIST = "true"     # Only allow RapidAPI IPs
```

Deploy:
```bash
bun run deploy
```

**4. Test Again**

After RapidAPI adds the header configuration:
```bash
curl --request GET \
  --url 'https://email-validation-deliverability-api1.p.rapidapi.com/v1/email/validate?email=test@gmail.com' \
  --header 'X-RapidAPI-Host: email-validation-deliverability-api1.p.rapidapi.com' \
  --header 'X-RapidAPI-Key: YOUR_KEY'
# Should now work!
```

---

## How to Find "Transformations" in RapidAPI

Different interfaces depending on your RapidAPI dashboard version:

### New Dashboard:
```
Provider Dashboard → Your API → Settings → Advanced → Transformations
```

### Old Dashboard:
```
Provider Dashboard → Your API → Endpoints → (gear icon) → Headers
```

### Alternative (API Proxy Settings):
```
Provider Dashboard → Your API → Settings → Proxy Configuration → Custom Headers
```

Look for any section that lets you add **custom request headers** or **header transformations**.

---

## Quick Decision Guide

### For Testing / Development:
- ✅ Keep security **disabled** (current setup)
- Test your API through RapidAPI
- Make sure everything works
- Users can call it, you get requests

### For Production / Launch:
- ✅ Enable security (Option 2 above)
- Configure RapidAPI to add proxy secret header
- Prevents direct access / bypass
- Better tracking and billing

---

## Verification Commands

**Check if security is working:**

```bash
# Direct access (should fail if security enabled)
curl "https://email-validator.jainhinanshu124.workers.dev/v1/email/validate?email=test@gmail.com"
# Expected: 403 Forbidden (with security ON)
# Expected: 200 OK (with security OFF)

# Health check (always works)
curl "https://email-validator.jainhinanshu124.workers.dev/ping"
# Expected: pong (always)
```

**Check current security status:**
```bash
wrangler tail
# Then make a request and watch logs
# You'll see: [security] messages if checks are active
```

---

## Current Status

✅ **Security is DISABLED** (for testing)
- Direct access: **Allowed**
- RapidAPI access: **Allowed**
- IP checking: **Disabled**
- Proxy secret checking: **Disabled**

🔒 **To enable security**: Follow Option 2 above

---

## Example RapidAPI Header Configuration

If RapidAPI asks for a screenshot or exact values:

**Configuration Type**: Custom Request Header
**Header Name**: `X-RapidAPI-Proxy-Secret`
**Header Value**: `59478320-00dc-11f1-8bb3-8124039e2126`
**Scope**: All endpoints
**Direction**: Request (to backend)

---

## Need Help?

1. **Can't find RapidAPI header settings?**
   - Contact RapidAPI support
   - Ask: "How do I add custom headers to requests forwarded to my backend?"

2. **Still getting 403?**
   ```bash
   # Check worker logs
   wrangler tail
   
   # Make a test request
   # Watch for security messages
   ```

3. **Want to test with security enabled locally?**
   ```bash
   # Add the header manually
   curl -H "X-RapidAPI-Proxy-Secret: 59478320-00dc-11f1-8bb3-8124039e2126" \
        "https://email-validator.jainhinanshu124.workers.dev/v1/email/validate?email=test@gmail.com"
   ```

---

## Restore Security Later

When you're ready to enable security:

```bash
# Restore backup
cp wrangler.toml.backup wrangler.toml

# Deploy
bun run deploy
```

Your API is now working with security disabled. Test it through RapidAPI, then decide if you want to enable security! 🚀
