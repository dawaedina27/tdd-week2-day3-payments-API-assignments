# Procedure — Payments API (Express + Jest)

This is the step-by-step procedure to develop the fake Payments API using strict TDD (red → green → refactor), matching the assignment tasks and grading rubric.

## 1) Project Setup
1. Create the project folder and initialize npm.
2. Install runtime and test dependencies.
3. Set the test script to run Jest.
4. Create the folder structure for `src/` and `tests/`.

Commands:
```bash
npm init -y
npm install express
npm install --save-dev jest supertest
```

`package.json`:
```json
"scripts": {
  "test": "jest --verbose"
}
```

Folders:
```
src/
  utils/
  services/
  repos/
  routes/
tests/
  unit/
  services/
  repos/
  routes/
```

## 2) Task 1 — Validators (Unit Tests First)
Goal: pure validation helpers with unit tests only.

Procedure:
1. Write the 16 required tests in `tests/unit/validators.test.js`.
2. Run tests and verify failures (red).
3. Implement the functions in `src/utils/validators.js`.
4. Run tests again until green.
5. Refactor only if necessary (keep small and clear).

Functions:
- `validateAmount(amount)`
- `validateCurrency(currency)`
- `validateEmail(email)`
- `generateId(prefix)`

## 3) Task 2 — PaymentService (Full TDD Cycle)
Goal: business logic with injected repository and no HTTP.

Procedure:
1. Write the required 22 tests in `tests/services/paymentService.test.js`.
2. Run tests and confirm red.
3. Implement `src/services/paymentService.js` incrementally to make tests pass.
4. Refactor after green:
   - Extract `STATUS` constants.
   - Extract `validateAmount` helper.
   - Extract status transition helper.
   - Split large methods if needed.

Service methods:
- `createCustomer(name, email)`
- `createPayment(customerId, amount, currency)`
- `capture(paymentId)`
- `fail(paymentId)`
- `refund(paymentId, amount)`
- `getPayment(id)`
- `getCustomer(id)`
- `getPaymentsForCustomer(customerId)`

## 4) Task 3 — FakeRepository + Test Doubles
Goal: fake repo and demonstrate stub/spy patterns.

Procedure:
1. Write 8 FakeRepository tests in `tests/repos/fakePaymentRepo.test.js`.
2. Run tests (red).
3. Implement `src/repos/fakePaymentRepo.js` as an in-memory repo.
4. Add the stub and spy tests to the service test file:
   - Stub a repo for `capture`.
   - Spy on audit logger in `fail`.

Fake repo methods:
- `saveCustomer`, `findCustomerById`, `findCustomerByEmail`
- `savePayment`, `findPaymentById`, `findPaymentsByCustomer`
- `saveRefund`, `findRefundsByPayment`, `clear`

## 5) Task 4 — Route Tests (Mock Service)
Goal: test HTTP layer only with service mocked.

Procedure:
1. Write route tests before route implementation.
2. Mock service methods in each test file.
3. Implement routes in `src/routes/*.js` to satisfy tests.
4. Validate inputs at route level and map service errors to HTTP codes.

Route files:
- `src/routes/customers.js`
- `src/routes/payments.js`
- `src/routes/refunds.js`

## 6) Task 5 — Edge Cases & Error Handling
Goal: add boundary, not-found, and 500 tests.

Procedure:
1. Add boundary and input-variation tests to route files:
   - Amount: 1, 0, -1, decimal
   - Name length: 1, 100, 101
2. Add all 404 tests for `:id` endpoints.
3. Add 500 tests for service failures with generic message.
4. Implement corresponding error handling in routes.

## 7) App Wiring
Goal: assemble an express app for local/manual testing.

Procedure:
1. Create `src/app.js` that wires up express, repo, service, and routers.
2. Keep app creation in a function for testability.

## 8) Run the Test Suite (Continuous)
Run tests after each red/green/refactor cycle:
```bash
npm test
```

## 9) Final Checks Before Submission
1. Ensure 60+ tests run green.
2. Confirm no service is used directly in route tests.
3. Confirm `STATUS` constants are used and no magic strings remain.
4. Verify generic error response for 500s.
5. Write README with setup, test instructions, and reflection paragraph (>=150 words).

That is the full procedure used to develop the project strictly TDD-first.
