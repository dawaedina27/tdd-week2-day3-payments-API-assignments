const express = require('express');
const { validateAmount, validateCurrency } = require('../utils/validators');

function isValidPaymentBody(body) {
  if (!body) return false;
  const { customerId, amount, currency } = body;
  if (!customerId || currency === undefined || amount === undefined) {
    return false;
  }
  if (!validateAmount(amount)) return false;
  // Keep currency validation at the route layer for 400-level errors.
  if (!validateCurrency(currency) || currency.length !== 3 || currency === '') return false;
  return true;
}

function createPaymentsRouter(service) {
  const router = express.Router();

  router.post('/', async (req, res) => {
    if (!isValidPaymentBody(req.body)) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    const { customerId, amount, currency } = req.body;

    try {
      const payment = await service.createPayment(customerId, amount, currency);
      return res.status(201).json(payment);
    } catch (err) {
      // Known business errors map to 404/400; anything else becomes 500.
      if (err.message === 'Customer not found') {
        return res.status(404).json({ error: 'Customer not found' });
      }
      if (err.message === 'Invalid amount' || err.message === 'Invalid currency') {
        return res.status(400).json({ error: 'Invalid input' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  router.get('/', async (req, res) => {
    try {
      const list = await service.listPayments(req.query.customerId);
      return res.status(200).json(list);
    } catch (err) {
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  router.get('/:id', async (req, res) => {
    const payment = await service.getPayment(req.params.id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    return res.status(200).json(payment);
  });

  router.post('/:id/capture', async (req, res) => {
    try {
      const payment = await service.capture(req.params.id);
      return res.status(200).json(payment);
    } catch (err) {
      if (err.message === 'Payment not found') {
        return res.status(404).json({ error: 'Payment not found' });
      }
      if (err.message === 'Cannot capture') {
        // 409 for invalid state transitions.
        return res.status(409).json({ error: 'Cannot capture' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  router.post('/:id/fail', async (req, res) => {
    try {
      const payment = await service.fail(req.params.id);
      return res.status(200).json(payment);
    } catch (err) {
      if (err.message === 'Payment not found') {
        return res.status(404).json({ error: 'Payment not found' });
      }
      if (err.message === 'Cannot fail') {
        // 409 for invalid state transitions.
        return res.status(409).json({ error: 'Cannot fail' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  return router;
}

module.exports = createPaymentsRouter;
