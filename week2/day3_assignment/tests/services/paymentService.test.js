const PaymentService = require('../../src/services/paymentService');
const FakePaymentRepo = require('../../src/repos/fakePaymentRepo');
const logger = require('../../src/utils/logger');

describe('PaymentService', () => {
  let repo;
  let service;

  beforeEach(() => {
    repo = new FakePaymentRepo();
    service = new PaymentService(repo);
  });

  describe('createCustomer', () => {
    test('returns a customer with the correct name and email', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      expect(customer.name).toBe('Alice');
      expect(customer.email).toBe('alice@example.com');
    });

    test("generates a unique id prefixed with 'cus_'", async () => {
      const customer = await service.createCustomer('Bob', 'bob@example.com');
      expect(customer.id.startsWith('cus_')).toBe(true);
    });

    test("throws 'Name is required' when name is empty", async () => {
      await expect(service.createCustomer('', 'a@b.com')).rejects.toThrow(
        'Name is required'
      );
    });

    test("throws 'Invalid email' when email has no '@'", async () => {
      await expect(service.createCustomer('Alice', 'alice.example.com')).rejects.toThrow(
        'Invalid email'
      );
    });

    test("throws 'Email already exists' when email is registered twice", async () => {
      await service.createCustomer('Alice', 'alice@example.com');
      await expect(service.createCustomer('Alicia', 'alice@example.com')).rejects.toThrow(
        'Email already exists'
      );
    });
  });

  describe('createPayment', () => {
    test("returns a payment with status 'pending'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      expect(payment.status).toBe('pending');
    });

    test("generates a unique id prefixed with 'pay_'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      expect(payment.id.startsWith('pay_')).toBe(true);
    });

    test("throws 'Customer not found' when customerId is unknown", async () => {
      await expect(service.createPayment('cus_missing', 1000, 'usd')).rejects.toThrow(
        'Customer not found'
      );
    });

    test("throws 'Invalid amount' when amount is 0", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      await expect(service.createPayment(customer.id, 0, 'usd')).rejects.toThrow(
        'Invalid amount'
      );
    });

    test("throws 'Invalid amount' when amount is negative", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      await expect(service.createPayment(customer.id, -1, 'usd')).rejects.toThrow(
        'Invalid amount'
      );
    });

    test("throws 'Invalid amount' when amount is a decimal like 9.99", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      await expect(service.createPayment(customer.id, 9.99, 'usd')).rejects.toThrow(
        'Invalid amount'
      );
    });

    test("throws 'Invalid currency' when currency is not 3 characters", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      await expect(service.createPayment(customer.id, 1000, 'us')).rejects.toThrow(
        'Invalid currency'
      );
    });
  });

  describe('capture', () => {
    test("changes payment status from 'pending' to 'succeeded'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      const result = await service.capture(payment.id);
      expect(result.status).toBe('succeeded');
    });

    test("throws 'Payment not found' when id is unknown", async () => {
      await expect(service.capture('pay_missing')).rejects.toThrow('Payment not found');
    });

    test("throws 'Cannot capture' when payment status is already 'succeeded'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await service.capture(payment.id);
      await expect(service.capture(payment.id)).rejects.toThrow('Cannot capture');
    });

    test("throws 'Cannot capture' when payment status is 'failed'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await service.fail(payment.id);
      await expect(service.capture(payment.id)).rejects.toThrow('Cannot capture');
    });
  });

  describe('fail', () => {
    test("changes payment status from 'pending' to 'failed'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      const result = await service.fail(payment.id);
      expect(result.status).toBe('failed');
    });
  });

  describe('refund', () => {
    test("throws 'Payment not found' when paymentId is unknown", async () => {
      await expect(service.refund('pay_missing', 100)).rejects.toThrow('Payment not found');
    });

    test('succeeds when refund amount equals exactly the payment amount (full refund)', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await service.capture(payment.id);
      const refund = await service.refund(payment.id, 1000);
      expect(refund.amount).toBe(1000);
    });

    test("throws 'Refund exceeds payment amount' when refund is greater than payment", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await service.capture(payment.id);
      await expect(service.refund(payment.id, 1001)).rejects.toThrow(
        'Refund exceeds payment amount'
      );
    });

    test("throws 'Cannot refund' when payment status is 'pending'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await expect(service.refund(payment.id, 100)).rejects.toThrow('Cannot refund');
    });

    test("throws 'Cannot refund' when payment status is 'failed'", async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      await service.fail(payment.id);
      await expect(service.refund(payment.id, 100)).rejects.toThrow('Cannot refund');
    });
  });

  describe('getPayment/getCustomer/getPaymentsForCustomer', () => {
    test('getPayment returns a payment by id', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');
      const found = await service.getPayment(payment.id);
      expect(found.id).toBe(payment.id);
    });

    test('getCustomer returns a customer by id', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const found = await service.getCustomer(customer.id);
      expect(found.email).toBe('alice@example.com');
    });

    test('getPaymentsForCustomer returns payments for a customer', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      await service.createPayment(customer.id, 1000, 'usd');
      await service.createPayment(customer.id, 2000, 'usd');
      const list = await service.getPaymentsForCustomer(customer.id);
      expect(list.length).toBe(2);
    });
  });

  describe('Task 3 - stub and spy tests', () => {
    test('stub: capture sets status to succeeded', async () => {
      // Stub repo to isolate capture logic without real storage.
      const stubRepo = {
        findPaymentById: jest.fn().mockResolvedValue({
          id: 'pay_1',
          amount: 1000,
          status: 'pending',
        }),
        savePayment: jest.fn().mockImplementation((p) => Promise.resolve(p)),
      };
      const stubService = new PaymentService(stubRepo);
      const result = await stubService.capture('pay_1');
      expect(result.status).toBe('succeeded');
    });

    test('spy: fail logs a warning and capture does not', async () => {
      const customer = await service.createCustomer('Alice', 'alice@example.com');
      const payment = await service.createPayment(customer.id, 1000, 'usd');

      // Spy on logger without changing implementation.
      const warnSpy = jest.spyOn(logger, 'warn');

      await service.fail(payment.id);
      expect(warnSpy).toHaveBeenCalled();
      const message = warnSpy.mock.calls[0][0];
      expect(message).toContain(payment.id);

      warnSpy.mockClear();

      const payment2 = await service.createPayment(customer.id, 2000, 'usd');
      await service.capture(payment2.id);
      expect(warnSpy).not.toHaveBeenCalled();

      warnSpy.mockRestore();
    });
  });
});
