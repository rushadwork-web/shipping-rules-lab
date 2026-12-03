# Shipping Rules Lab

A free, independent technical demonstration published for Rushad Bhagwagar, full-stack web developer, designer and strategist in Mumbai.

Live demo: https://rushadbhagwagar.com/labs/shipping-rules/
Case study: https://rushadbhagwagar.com/work/shipping-rules-lab/

Created with Codex implementation, documentation and testing assistance. This is new demonstration work, not a client deployment or a claim of unaided authorship.

## Run tests

Requires Node.js 22 or newer. No dependencies or paid services.

    node --test shipping.test.mjs

Run the standalone local API:

    node server.mjs

Send the example JSON below to http://127.0.0.1:8787/api/shipping-quote. This local server exposes the API; the interactive browser interface is available at the live demo link above.

`shipping.mjs` exports the pure `quote(input)` function and the Fetch API handler `handleApi(request)`. Import either in your own JavaScript environment. The browser interface calls the deployed API, not a local calculation fallback.

## API

POST /api/shipping-quote with Content-Type: application/json

    {"subtotalPaise":200000,"weightGrams":500,"zone":"national","payment":"prepaid"}

Amounts are integer paise. Weight is integer grams (1–20,000). Subtotal range is 1–100,000,000 paise. Zones: local, national, remote. Payments: prepaid, cod. Response contains eligibility, shipping, payment fee, nullable payable total, remaining threshold, policy version and rule trace.

HTTP status: 200 valid business evaluation (including an ineligible payment), 400 malformed JSON, 405 wrong method, 413 oversized body, 415 wrong media type, 422 invalid fields, 500 unexpected failure. Maximum request body: 4,096 bytes; responses use Cache-Control: no-store.

## Sample rules

First 500 g: local INR 60, national INR 90, remote INR 140. Each additional started 500 g costs INR 25. Shipping waived at INR 2,500 except remote. COD costs INR 49, limited to INR 10,000 outside remote zones. No tax or discounts are applied. See the case study for scope and production considerations.

No database, credentials, authentication, customer data, payment processing or third-party API is involved. Production integrations need platform adapters, merchant authentication, configuration, rate limiting, observability and actual carrier policies.

## Architecture

Browser form → JSON POST → validation → pure policy engine → JSON decision trace → accessible result.

`browser.js` renders output with textContent. `shipping.test.mjs` contains 14 unit/API tests. `server.mjs` runs the standalone local API. The live portfolio embeds the same policy module in a Cloudflare-compatible Worker; three additional integration tests in the portfolio source verify that built handler, static assets and existing pages. The public repository and downloaded archive contain the self-contained policy module, standalone API server, unit/API tests and browser source.

Copyright 2026 Rushad Bhagwagar. Code released under the MIT License; see LICENSE.
