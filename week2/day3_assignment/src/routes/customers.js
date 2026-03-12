const express = require('express');
const { validateEmail } = require('../utils/validators');

function isValidName(name) {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  // Name must be 1..100 non-whitespace characters.
  return trimmed.length >= 1 && trimmed.length <= 100;
}

function createCustomersRouter(service) {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const body = req.body || {};
    const { name, email } = body;

    // Route-level shape validation only; business rules live in the service.
    if (!isValidName(name) || !email) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    try {
      const customer = await service.createCustomer(name, email);
      return res.status(201).json(customer);
    } catch (err) {
      // Map known service errors to HTTP status codes.
      if (err.message === 'Email already exists') {
        return res.status(409).json({ error: 'Email already exists' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  router.get('/:id', async (req, res) => {
    const customer = await service.getCustomer(req.params.id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    return res.status(200).json(customer);
  });

  router.get('/:id/payments', async (req, res) => {
    try {
      const payments = await service.getPaymentsForCustomer(req.params.id);
      return res.status(200).json(payments);
    } catch (err) {
      if (err.message === 'Customer not found') {
        return res.status(404).json({ error: 'Customer not found' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  return router;
}

module.exports = createCustomersRouter;
