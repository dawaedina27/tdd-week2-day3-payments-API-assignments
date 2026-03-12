const express = require('express');
const request = require('supertest');
const createPaymentsRouter = require('../../src/routes/payments');

describe('payments routes', () => {
  let app;
  let service;

  beforeEach(() => {
    service = {
      createPayment: jest.fn(),
      getPayment: jest.fn(),
      capture: jest.fn(),
      fail: jest.fn(),
      listPayments: jest.fn(),
    };
    app = express();
    app.use(express.json());
    app.use('/payments', createPaymentsRouter(service));
  });

  test("returns 201 and the payment with status 'pending' on valid input", async () => {
    const payment = {
      id: 'pay_1',
      customerId: 'cus_1',
      amount: 1000,
      currency: 'usd',
      status: 'pending',
    };
    service.createPayment.mockResolvedValue(payment);

    const res = await request(app).post('/payments').send({
      customerId: 'cus_1',
      amount: 1000,
      currency: 'usd',
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(payment);
  });

  test('returns 400 when amount is missing', async () => {
    const res = await request(app)
      .post('/payments')
      .send({ customerId: 'cus_1', currency: 'usd' });

    expect(res.status).toBe(400);
  });

  test('returns 400 when currency is missing', async () => {
    const res = await request(app)
      .post('/payments')
      .send({ customerId: 'cus_1', amount: 1000 });

    expect(res.status).toBe(400);
  });

  test('returns 400 when customerId is missing', async () => {
    const res = await request(app)
      .post('/payments')
      .send({ amount: 1000, currency: 'usd' });

    expect(res.status).toBe(400);
  });

  test("returns 500 with { error: 'Something went wrong' } when service throws unexpectedly", async () => {
    service.createPayment.mockRejectedValue(new Error('DB down'));

    const res = await request(app).post('/payments').send({
      customerId: 'cus_1',
      amount: 1000,
      currency: 'usd',
    });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Something went wrong' });
  });

  test('returns 200 and the updated payment when capture succeeds', async () => {
    const payment = { id: 'pay_1', status: 'succeeded' };
    service.capture.mockResolvedValue(payment);

    const res = await request(app).post('/payments/pay_1/capture');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(payment);
  });

  test('returns 404 when payment id is unknown (capture)', async () => {
    service.capture.mockRejectedValue(new Error('Payment not found'));

    const res = await request(app).post('/payments/pay_missing/capture');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Payment not found' });
  });

  test('returns 409 when payment cannot be captured (already succeeded or failed)', async () => {
    service.capture.mockRejectedValue(new Error('Cannot capture'));

    const res = await request(app).post('/payments/pay_1/capture');

    expect(res.status).toBe(409);
  });

  test('returns 404 when payment id is unknown (fail)', async () => {
    service.fail.mockRejectedValue(new Error('Payment not found'));

    const res = await request(app).post('/payments/pay_missing/fail');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Payment not found' });
  });

  test('GET /payments returns 200 and a list of all payments', async () => {
    service.listPayments.mockResolvedValue([{ id: 'pay_1' }]);

    const res = await request(app).get('/payments');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'pay_1' }]);
  });

  test('GET /payments returns 500 when service throws unexpectedly', async () => {
    service.listPayments.mockRejectedValue(new Error('DB down'));

    const res = await request(app).get('/payments');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Something went wrong' });
  });

  test('GET /payments/:id returns 404 with error message when unknown id', async () => {
    service.getPayment.mockResolvedValue(null);

    const res = await request(app).get('/payments/pay_missing');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Payment not found' });
  });

  describe('boundary and input variation tests for POST /payments', () => {
    test('amount of 1 (minimum) -> 201', async () => {
      service.createPayment.mockResolvedValue({ id: 'pay_1', status: 'pending' });

      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: 1,
        currency: 'usd',
      });

      expect(res.status).toBe(201);
    });

    test('amount of 0 -> 400', async () => {
      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: 0,
        currency: 'usd',
      });

      expect(res.status).toBe(400);
    });

    test('amount of -1 -> 400', async () => {
      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: -1,
        currency: 'usd',
      });

      expect(res.status).toBe(400);
    });

    test('amount of 9.99 (decimal) -> 400', async () => {
      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: 9.99,
        currency: 'usd',
      });

      expect(res.status).toBe(400);
    });

    test('no body at all -> 400', async () => {
      const res = await request(app).post('/payments');
      expect(res.status).toBe(400);
    });

    test('amount: null -> 400', async () => {
      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: null,
        currency: 'usd',
      });

      expect(res.status).toBe(400);
    });

    test('currency: "" (empty string) -> 400', async () => {
      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: 1000,
        currency: '',
      });

      expect(res.status).toBe(400);
    });

    test('service throws after validation passes -> 500 + generic message', async () => {
      service.createPayment.mockRejectedValue(new Error('Unexpected error'));

      const res = await request(app).post('/payments').send({
        customerId: 'cus_1',
        amount: 1000,
        currency: 'usd',
      });

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: 'Something went wrong' });
    });
  });
});
