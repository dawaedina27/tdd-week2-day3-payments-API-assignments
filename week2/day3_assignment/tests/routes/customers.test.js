const express = require('express');
const request = require('supertest');
const createCustomersRouter = require('../../src/routes/customers');

describe('customers routes', () => {
  let app;
  let service;

  beforeEach(() => {
    service = {
      createCustomer: jest.fn(),
      getCustomer: jest.fn(),
      getPaymentsForCustomer: jest.fn(),
    };
    app = express();
    app.use(express.json());
    app.use('/customers', createCustomersRouter(service));
  });

  test('returns 201 and the new customer object on valid input', async () => {
    const customer = { id: 'cus_1', name: 'Alice', email: 'alice@example.com' };
    service.createCustomer.mockResolvedValue(customer);

    const res = await request(app)
      .post('/customers')
      .send({ name: 'Alice', email: 'alice@example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(customer);
  });

  test('returns 400 when name is missing from the body', async () => {
    const res = await request(app)
      .post('/customers')
      .send({ email: 'alice@example.com' });

    expect(res.status).toBe(400);
  });

  test('returns 400 when email is missing from the body', async () => {
    const res = await request(app).post('/customers').send({ name: 'Alice' });
    expect(res.status).toBe(400);
  });

  test('service.createCustomer is NOT called when input is invalid', async () => {
    await request(app).post('/customers').send({ name: 'Alice' });
    expect(service.createCustomer).not.toHaveBeenCalled();
  });

  test('name length boundary: 1 character is accepted', async () => {
    const customer = { id: 'cus_1', name: 'A', email: 'a@b.com' };
    service.createCustomer.mockResolvedValue(customer);

    const res = await request(app).post('/customers').send({
      name: 'A',
      email: 'a@b.com',
    });

    expect(res.status).toBe(201);
  });

  test('name length boundary: 100 characters is accepted', async () => {
    const name = 'a'.repeat(100);
    const customer = { id: 'cus_1', name, email: 'a@b.com' };
    service.createCustomer.mockResolvedValue(customer);

    const res = await request(app).post('/customers').send({ name, email: 'a@b.com' });
    expect(res.status).toBe(201);
  });

  test('name length boundary: 101 characters is rejected', async () => {
    const name = 'a'.repeat(101);
    const res = await request(app).post('/customers').send({ name, email: 'a@b.com' });
    expect(res.status).toBe(400);
  });

  test("returns 400 when email has no '@'", async () => {
    const res = await request(app)
      .post('/customers')
      .send({ name: 'Alice', email: 'alice.example.com' });

    expect(res.status).toBe(400);
  });

  test('returns 409 Conflict when email already exists', async () => {
    service.createCustomer.mockRejectedValue(new Error('Email already exists'));

    const res = await request(app)
      .post('/customers')
      .send({ name: 'Alice', email: 'alice@example.com' });

    expect(res.status).toBe(409);
  });

  test('GET /customers/:id returns 404 with error message when unknown id', async () => {
    service.getCustomer.mockResolvedValue(null);

    const res = await request(app).get('/customers/cus_missing');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Customer not found' });
  });

  test('GET /customers/:id/payments returns 404 with error message when unknown id', async () => {
    service.getPaymentsForCustomer.mockRejectedValue(new Error('Customer not found'));

    const res = await request(app).get('/customers/cus_missing/payments');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Customer not found' });
  });
});
