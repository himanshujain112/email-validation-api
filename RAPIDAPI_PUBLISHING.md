# RapidAPI Publishing Guide

## Step-by-Step Setup in RapidAPI Provider Dashboard

### 1. Create/Edit Your API

1. Go to **RapidAPI Provider Dashboard**: https://provider.rapidapi.com/
2. Click **"Add New API"** or edit existing one
3. Fill in basic info:
   - **API Name**: Email Validator (or your preferred name)
   - **Category**: Data / Email Validation
   - **Description**: Professional email validation API with MX checks, typo detection, and disposable email filtering

### 2. Configure Base URL

**Important**: Set your worker URL as the base URL

```
Base URL: https://email-validator.jainhinanshu124.workers.dev
```

**DO NOT include** `/v1/email/validate` in the base URL - that's the endpoint path.

### 3. Add API Endpoints

#### Endpoint 1: Single Email Validation

**Configuration:**
- **Method**: `GET`
- **Path**: `/v1/email/validate`
- **Name**: Validate Single Email
- **Description**: Validates a single email address with comprehensive checks

**Parameters:**

| Name | Type | Location | Required | Description | Default |
|------|------|----------|----------|-------------|---------|
| `email` | string | query | Yes | Email address to validate | - |
| `mx` | boolean | query | No | Enable MX record check | `true` |
| `suggest` | boolean | query | No | Enable typo suggestions | `true` |

**Response Example:**
```json
{
  "email": "test@gmail.com",
  "verdict": "valid",
  "score": 90,
  "reason": "free_email_provider",
  "checks": {
    "syntax": true,
    "domain_exists": true,
    "mx_found": true,
    "disposable": false,
    "role_based": false,
    "free_provider": true
  },
  "mx": {
    "host": "gmail-smtp-in.l.google.com",
    "priority": 5,
    "ip": "172.253.118.26"
  },
  "meta": {
    "execution_ms": 68,
    "cached": false
  }
}
```

#### Endpoint 2: Bulk Email Validation

**Configuration:**
- **Method**: `POST`
- **Path**: `/v1/email/bulk`
- **Name**: Validate Bulk Emails
- **Description**: Validates multiple email addresses (max 100 per request)

**Request Body Schema:**
```json
{
  "type": "object",
  "properties": {
    "emails": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Array of email addresses to validate (max 100)",
      "example": ["test1@gmail.com", "test2@yahoo.com"]
    }
  },
  "required": ["emails"]
}
```

**Response Example:**
```json
{
  "results": [
    {
      "email": "test1@gmail.com",
      "verdict": "valid",
      "score": 90,
      ...
    },
    {
      "email": "test2@yahoo.com",
      "verdict": "valid",
      "score": 90,
      ...
    }
  ],
  "meta": {
    "total": 2,
    "processed": 2
  }
}
```

### 4. Authentication Settings

**In RapidAPI Dashboard → API Settings:**

1. **Authentication Type**: RapidAPI handles this automatically
2. **Proxy Secret**: `59478320-00dc-11f1-8bb3-8124039e2126`
   - RapidAPI will automatically add this header to all requests
   - Your worker validates it

### 5. Test Your Endpoints

**In RapidAPI Test Console:**

**Test 1: Single Validation**
```
GET /v1/email/validate?email=test@gmail.com
```
Expected: 200 OK with validation result

**Test 2: Invalid Email**
```
GET /v1/email/validate?email=invalid@
```
Expected: 200 OK with "invalid" verdict

**Test 3: Disposable Email**
```
GET /v1/email/validate?email=test@mailinator.com
```
Expected: 200 OK with "disposable_domain" reason

**Test 4: Bulk Validation**
```
POST /v1/email/bulk
Body: {"emails": ["test@gmail.com", "test@yahoo.com"]}
```
Expected: 200 OK with results array

### 6. Pricing Plans (Optional)

Set up pricing tiers for your API:

**Free Tier:**
- 100 requests/month
- Rate limit: 10 requests/hour

**Basic Tier ($9.99/month):**
- 10,000 requests/month
- Rate limit: 100 requests/hour

**Pro Tier ($49.99/month):**
- 100,000 requests/month
- Rate limit: 1000 requests/hour

*(Adjust as needed)*

### 7. Documentation

Add comprehensive docs with examples:

**Code Examples** (RapidAPI auto-generates these):
- cURL
- JavaScript (fetch)
- Python (requests)
- PHP
- Ruby
- Java
- etc.

**Description Template:**
```markdown
# Email Validator API

Professional email validation API powered by Cloudflare Workers.

## Features
- ✅ Syntax validation (RFC 5322)
- ✅ Domain existence check
- ✅ MX record validation
- ✅ Disposable email detection
- ✅ Role-based email detection (admin@, support@, etc.)
- ✅ Free provider detection
- ✅ Typo suggestions (e.g., gmial.com → gmail.com)
- ✅ Fast response (<100ms)
- ✅ Global CDN (200+ locations)

## Use Cases
- User registration validation
- Email list cleaning
- CRM data validation
- Marketing campaign optimization

## Verdicts
- **valid**: Email passes all checks (score 90-100)
- **risky**: Minor issues detected (score 50-89)
- **invalid**: Critical issues found (score <50)

## Response Fields
- `verdict`: Validation result (valid/risky/invalid)
- `score`: Quality score (0-100)
- `reason`: Primary reason for verdict
- `checks`: Detailed check results
- `mx`: Mail server information (if available)
- `domain`: Domain information and suggestions
```

---

## Testing Your Published API

### From RapidAPI Hub (as a user would):

```bash
curl --request GET \
  --url 'https://YOUR-API-NAME.p.rapidapi.com/v1/email/validate?email=test@gmail.com' \
  --header 'X-RapidAPI-Host: YOUR-API-NAME.p.rapidapi.com' \
  --header 'X-RapidAPI-Key: YOUR_RAPIDAPI_KEY'
```

Replace:
- `YOUR-API-NAME` with your RapidAPI API name
- `YOUR_RAPIDAPI_KEY` with your RapidAPI key (get from dashboard)

---

## Important URLs

**Your Worker (Direct):**
```
https://email-validator.jainhinanshu124.workers.dev
```
⚠️ **Blocked** for direct access (security enabled)

**Your RapidAPI URL (Once published):**
```
https://your-api-name.p.rapidapi.com
```
✅ **Works** for all users with RapidAPI key

---

## Verification Checklist

Before publishing:

- [ ] Base URL set correctly
- [ ] Both endpoints added (GET /v1/email/validate, POST /v1/email/bulk)
- [ ] Parameter schemas defined
- [ ] Response examples added
- [ ] Tested in RapidAPI console
- [ ] Documentation written
- [ ] Pricing tiers configured (if monetizing)
- [ ] Security working (direct access blocked)
- [ ] Proxy secret configured

---

## Support & Monitoring

**View API Analytics:**
- RapidAPI Dashboard → Analytics
- Shows: requests, errors, users, revenue

**View Worker Logs:**
```bash
wrangler tail
```

**Monitor Performance:**
- Cloudflare Dashboard → Workers → email-validator → Metrics

---

## Example Request Flow

```
┌─────────────────────────────────────────┐
│ User makes request with RapidAPI key    │
│ curl -H "X-RapidAPI-Key: abc123"        │
│   https://your-api.p.rapidapi.com       │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ RapidAPI validates user key             │
│ Checks rate limits                      │
│ Adds proxy secret header                │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ Request sent to your worker             │
│ https://email-validator.*.workers.dev   │
│ With headers:                           │
│   X-RapidAPI-Proxy-Secret: 59478...    │
│   X-RapidAPI-User: user_abc123         │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ Your worker validates:                  │
│ ✓ IP is from RapidAPI                  │
│ ✓ Proxy secret matches                 │
│ ✓ Processes email validation           │
└─────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ Response returned to user               │
│ {"verdict": "valid", ...}               │
└─────────────────────────────────────────┘
```

Your API is ready to publish on RapidAPI! 🚀
