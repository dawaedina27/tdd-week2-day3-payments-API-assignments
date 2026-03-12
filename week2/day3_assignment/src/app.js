const express = require('express');
const PaymentService = require('./services/paymentService');
const FakePaymentRepo = require('./repos/fakePaymentRepo');
const createCustomersRouter = require('./routes/customers');
const createPaymentsRouter = require('./routes/payments');
const createRefundsRouter = require('./routes/refunds');

function createApp() {
  const app = express();
  app.use(express.json());

  // In-memory repo + service; no external DB for this assignment.
  const repo = new FakePaymentRepo();
  const service = new PaymentService(repo);

  app.use('/customers', createCustomersRouter(service));
  app.use('/payments', createPaymentsRouter(service));
  app.use('/refunds', createRefundsRouter(service));

  return app;
}

module.exports = createApp;
