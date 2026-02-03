# Email Validator API - Cloudflare Workers

An email validation API designed for RapidAPI, running on Cloudflare Workers.

## Features

- **Single Email Validation**: Validates individual email addresses with comprehensive checks
- **Bulk Email Validation**: Validate up to 100 emails in a single request
- **DNS Checks**: MX record validation, domain existence verification using DNS-over-HTTPS
- **Typo Detection**: Suggests corrections for common email typos (e.g., gmial.com → gmail.com)
- **Disposable Email Detection**: Identifies temporary/disposable email providers
- **Role-based Email Detection**: Detects generic role emails (admin@, support@, etc.)
- **Free Provider Detection**: Identifies free email providers (gmail.com, yahoo.com, etc.)
- **Caching**: Built-in caching using Cloudflare's Cache API for improved performance

## Technology Stack

- **Runtime**: Cloudflare Workers (serverless)
- **Language**: TypeScript
- **DNS Resolution**: DNS-over-HTTPS (Cloudflare 1.1.1.1)
- **Caching**: Cloudflare Cache API
- **Rate Limiting**: Handled by RapidAPI

## Local Development

### Prerequisites

- [Bun](https://bun.sh) installed
- Cloudflare account (for deployment)

### Setup

1. Install dependencies:
   ```bash
   bun install
   ```

2. Run in development mode:
   ```bash
   bun run dev:worker
   ```

   This starts the Cloudflare Workers local development server.

3. Test the API:
   ```bash
   # Health check
   curl http://localhost:8787/ping
   
   # Single validation
   curl "http://localhost:8787/v1/email/validate?email=test@example.com"
   
   # Bulk validation
   curl -X POST http://localhost:8787/v1/email/bulk \
     -H "Content-Type: application/json" \
     -d '{"emails": ["test1@example.com", "test2@example.com"]}'
   ```

## API Endpoints

### `GET /ping`
Health check endpoint.

**Response**: `pong`

---

### `GET /v1/email/validate`
Validates a single email address.

**Query Parameters**:
- `email` (required): Email address to validate
- `mx` (optional): Enable MX record check (default: `true`)
- `suggest` (optional): Enable typo suggestions (default: `true`)

**Example**:
```bash
curl "http://localhost:8787/v1/email/validate?email=john@gmial.com"
```

**Response**:
```json
{
  "email": "john@gmial.com",
  "verdict": "risky",
  "score": 65,
  "reason": "domain_typo",
  "checks": {
    "syntax": true,
    "domain_exists": true,
    "mx_found": true,
    "disposable": false,
    "role_based": false,
    "free_provider": false
  },
  "domain": {
    "input": "gmial.com",
    "normalized": "gmail.com",
    "suggestion": "john@gmail.com"
  },
  "mx": {
    "host": "gmail-smtp-in.l.google.com",
    "priority": 5,
    "ip": "142.250.27.27"
  },
  "meta": {
    "execution_ms": 234,
    "cached": false
  }
}
```

---

### `POST /v1/email/bulk`
Validates multiple email addresses (max 100).

**Request Body**:
```json
{
  "emails": ["email1@example.com", "email2@example.com"]
}
```

**Response**:
```json
{
  "results": [
    { /* validation result 1 */ },
    { /* validation result 2 */ }
  ],
  "meta": {
    "total": 2,
    "processed": 2
  }
}
```

## Deployment

### Deploy to Cloudflare Workers

1. Authenticate with Cloudflare:
   ```bash
   bunx wrangler login
   ```

2. Deploy to production:
   ```bash
   bun run deploy
   ```

3. Deploy to staging:
   ```bash
   bun run deploy:staging
   ```

### Configuration

Edit `wrangler.toml` to customize your Worker configuration:

```toml
name = "email-validator"
main = "src/worker.ts"
compatibility_date = "2024-01-01"
```

## Validation Verdicts

The API returns one of four verdicts:

- **`valid`**: Email passes all checks (score 90-100)
- **`risky`**: Email has minor issues like typos or free providers (score 50-89)
- **`invalid`**: Email has critical issues (score < 50)
- **`unknown`**: Validation encountered an error

## Architecture

### Migration from Express

This API was migrated from Express.js to Cloudflare Workers. Key changes:

1. **DNS Resolution**: Replaced Node.js `dns` module with DNS-over-HTTPS API
2. **Caching**: Replaced in-memory Map with Cloudflare Cache API
3. **Rate Limiting**: Removed express-rate-limit (handled by RapidAPI)
4. **Request/Response**: Replaced Express types with standard Web APIs

### Key Files

- `src/worker.ts` - Cloudflare Workers entry point
- `src/engine/validator.ts` - Core validation logic
- `src/checks/*` - Individual validation checks
- `src/infra/dnsOverHttps.ts` - DNS-over-HTTPS implementation
- `src/infra/dnsCache.ts` - Caching implementation

## Performance

- **DNS Caching**: DNS lookups cached for 5 minutes
- **Serverless**: Zero cold starts with Cloudflare Workers
- **Global**: Deployed to Cloudflare's global network (200+ data centers)

## License

Private project for RapidAPI.
