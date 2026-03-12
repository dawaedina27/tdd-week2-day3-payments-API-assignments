# Payments API (Fake)

A fake payment server built with Express and Jest using strict TDD. It simulates customers, payments, and refunds entirely in memory. The focus is the test suite and TDD workflow, not infrastructure.

## Setup
```bash
npm install
```

## Run Tests
```bash
npm test
```

## Run Server
```bash
node server.js
```

## Endpoints
- `POST /customers`
- `GET /customers/:id`
- `GET /customers/:id/payments`
- `POST /payments`
- `GET /payments`
- `GET /payments/:id`
- `POST /payments/:id/capture`
- `POST /payments/:id/fail`
- `POST /refunds`
- `GET /refunds/:id`

## Reflection (TDD)
This project reinforced a strict red-green-refactor cadence and made the boundaries between layers very clear. Writing the validator tests first provided a safe foundation, then the PaymentService tests drove the business rules without any HTTP or persistence concerns. That separation mattered when route tests were added: the routes only validated shape and mapped errors to status codes while the mocked service handled the behavior. It kept the route layer thin and prevented duplication of business logic assertions. The fake repository tests forced me to keep data access deterministic and isolated, which made the service tests reliable and fast. The stub and spy exercises were especially helpful: stubbing allowed me to verify capture transitions without a real repo, and the spy verified audit logging behavior without replacing it. Refactoring after green was also practical: extracting constants and helpers reduced duplication and made status transitions safer. Overall, the tests function as a specification and help prevent regressions when behavior changes.
