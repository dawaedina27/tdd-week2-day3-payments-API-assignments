const express = require('express');
const { validateAmount } = require('../utils/validators');

function createRefundsRouter(service) {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const body = req.body || {};
    const { paymentId, amount } = body;

    // Basic shape validation at route layer.
    if (!paymentId || amount === undefined || !validateAmount(amount)) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    try {
      const refund = await service.refund(paymentId, amount);
      return res.status(201).json(refund);
    } catch (err) {
      // Map expected business errors to HTTP status codes.
      if (err.message === 'Refund exceeds payment amount') {
        return res.status(422).json({ error: 'Refund exceeds payment amount' });
      }
      if (err.message === 'Payment not found') {
        return res.status(404).json({ error: 'Payment not found' });
      }
      if (err.message === 'Cannot refund') {
        return res.status(409).json({ error: 'Cannot refund' });
      }
      if (err.message === 'Invalid amount') {
        return res.status(400).json({ error: 'Invalid input' });
      }
      return res.status(500).json({ error: 'Something went wrong' });
    }
  });

  router.get('/:id', async (req, res) => {
    const refund = await service.getRefund(req.params.id);
    if (!refund) {
      return res.status(404).json({ error: 'Refund not found' });
    }
    return res.status(200).json(refund);
  });

  return router;
}

module.exports = createRefundsRouter;
