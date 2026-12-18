# Netlify Go Function deployment

The repository root `netlify.toml` uses `backend/` as Netlify's base directory. Netlify builds the Go function from `backend/netlify/functions/api/`; requests under `/api/*` are internally rewritten to that function. The function adapts Netlify's Lambda-compatible proxy event to the existing Gin HTTP handler.

## Netlify environment variables

Configure these in **Site configuration → Environment variables**, available to Functions:

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_ENV` | Yes | Set to `production`. |
| `DB_DRIVER` | Yes | Set to `postgres`; production will not use memory storage. |
| `DATABASE_URL` | Yes | PostgreSQL connection URL, preferably from a managed database with TLS enabled. |
| `JWT_SECRET` | Yes | Random secret of at least 32 characters. |
| `AI_SERVICE_API_KEY` | Yes | Internal credential required by the existing production config; store only in Netlify, never Vercel/browser variables. |
| `AI_SERVICE_URL` | Yes | Reachable base URL of the deployed AI service. |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated exact Vercel production origin. Add `https://*.vercel.app` only if Vercel preview deployments need browser access. |

Optional tuning/settings: `APP_NAME`, `JWT_EXPIRES_IN`, `DB_MAX_CONNS`, `DB_MIN_CONNS`, `DB_MAX_CONN_LIFETIME`, `DB_MAX_CONN_IDLE_TIME`, `RATE_LIMIT_RPS`, `RATE_LIMIT_BURST`, `AI_SERVICE_TIMEOUT`, and the all-or-nothing owner bootstrap trio `BOOTSTRAP_OWNER_USERNAME`, `BOOTSTRAP_OWNER_EMAIL`, `BOOTSTRAP_OWNER_PASSWORD`. For a serverless PostgreSQL plan, size `DB_MAX_CONNS` and `DB_MIN_CONNS` for the provider's total connection allowance and expected function instances. Do not set secrets in `netlify.toml`.

The frontend's Vercel environment should set `VITE_API_URL` to the Netlify site origin, without `/api/v1`; the frontend already appends that API prefix. Do not expose the AI key, JWT secret, or database URL through Vercel frontend variables.

## Deployment

1. Connect the monorepo repository to Netlify; it reads the root `netlify.toml` and uses `backend/` as the base.
2. Set the environment variables above in Netlify. Replace the CORS example with the actual Vercel production origin.
3. Deploy from the Netlify dashboard or CLI. The configured build command runs `go test ./...` before publishing the empty `backend/netlify-public/` directory and function bundle.
4. Set `VITE_API_URL` in Vercel to the Netlify origin and redeploy the frontend.
5. Check `https://<netlify-site>/api/v1/health`. The existing readiness handler reports HTTP 200 when PostgreSQL is reachable and HTTP 503 otherwise.

Deployment and live database connectivity have not been exercised by this repository change. The existing startup path runs migrations when a function instance initializes; validate cold-start duration and managed PostgreSQL connection limits in the target Netlify and database plans before production traffic.
