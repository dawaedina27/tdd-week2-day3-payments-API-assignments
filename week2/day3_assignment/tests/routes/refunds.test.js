const express = require('express');
const request = require('supertest');
const createRefundsRouter = require('../../src/routes/refunds');

describe('refunds routes', () => {
  let app;
  let service;

  beforeEach(() => {
    service = {
      refund: jest.fn(),
      getRefund: jest.fn(),
    };
    app = express();
    app.use(express.json());
    app.use('/refunds', createRefundsRouter(service));
  });

  test('returns 201 and the refund object on valid input', async () => {
    const refund = { id: 'ref_1', paymentId: 'pay_1', amount: 1000, status: 'succeeded' };
    service.refund.mockResolvedValue(refund);

    const res = await request(app).post('/refunds').send({
      paymentId: 'pay_1',
      amount: 1000,
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(refund);
  });

  test('returns 400 when paymentId is missing', async () => {
    const res = await request(app).post('/refunds').send({ amount: 1000 });
    expect(res.status).toBe(400);
  });

  test('returns 400 when amount is missing', async () => {
    const res = await request(app).post('/refunds').send({ paymentId: 'pay_1' });
    expect(res.status).toBe(400);
  });

  test('returns 422 when refund amount exceeds the payment amount', async () => {
    service.refund.mockRejectedValue(new Error('Refund exceeds payment amount'));

    const res = await request(app).post('/refunds').send({
      paymentId: 'pay_1',
      amount: 1001,
    });

    expect(res.status).toBe(422);
  });

  test('full refund equal to payment amount -> 201', async () => {
    service.refund.mockResolvedValue({ id: 'ref_1', paymentId: 'pay_1', amount: 1000 });

    const res = await request(app).post('/refunds').send({
      paymentId: 'pay_1',
      amount: 1000,
    });

    expect(res.status).toBe(201);
  });

  test('one penny over the payment amount -> 422', async () => {
    service.refund.mockRejectedValue(new Error('Refund exceeds payment amount'));

    const res = await request(app).post('/refunds').send({
      paymentId: 'pay_1',
      amount: 1001,
    });

    expect(res.status).toBe(422);
  });

  test('GET /refunds/:id returns 404 with error message when unknown id', async () => {
    service.getRefund.mockResolvedValue(null);

    const res = await request(app).get('/refunds/ref_missing');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Refund not found' });
  });

  test('POST /refunds returns 500 when service throws unexpectedly', async () => {
    service.refund.mockRejectedValue(new Error('DB down'));

    const res = await request(app).post('/refunds').send({
      paymentId: 'pay_1',
      amount: 1000,
    });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Something went wrong' });
  });
});
