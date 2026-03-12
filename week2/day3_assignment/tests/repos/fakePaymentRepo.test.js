const FakePaymentRepo = require('../../src/repos/fakePaymentRepo');

describe('FakePaymentRepo', () => {
  let repo;

  beforeEach(() => {
    repo = new FakePaymentRepo();
    repo.clear();
  });

  test('saveCustomer stores a customer so findCustomerById returns it', () => {
    const customer = { id: 'cus_1', name: 'Alice', email: 'alice@example.com' };
    repo.saveCustomer(customer);
    const found = repo.findCustomerById('cus_1');
    expect(found).toEqual(customer);
  });

  test('findCustomerById returns null for an unknown id', () => {
    const found = repo.findCustomerById('cus_missing');
    expect(found).toBeNull();
  });

  test('findCustomerByEmail returns the customer when email matches', () => {
    const customer = { id: 'cus_1', name: 'Alice', email: 'alice@example.com' };
    repo.saveCustomer(customer);
    const found = repo.findCustomerByEmail('alice@example.com');
    expect(found).toEqual(customer);
  });

  test('findCustomerByEmail returns null when email does not match', () => {
    const customer = { id: 'cus_1', name: 'Alice', email: 'alice@example.com' };
    repo.saveCustomer(customer);
    const found = repo.findCustomerByEmail('bob@example.com');
    expect(found).toBeNull();
  });

  test('savePayment stores a payment so findPaymentById returns it', () => {
    const payment = { id: 'pay_1', customerId: 'cus_1', amount: 1000 };
    repo.savePayment(payment);
    const found = repo.findPaymentById('pay_1');
    expect(found).toEqual(payment);
  });

  test('findPaymentsByCustomer returns only payments for the given customerId', () => {
    const p1 = { id: 'pay_1', customerId: 'cus_1', amount: 1000 };
    const p2 = { id: 'pay_2', customerId: 'cus_2', amount: 2000 };
    const p3 = { id: 'pay_3', customerId: 'cus_1', amount: 3000 };
    repo.savePayment(p1);
    repo.savePayment(p2);
    repo.savePayment(p3);
    const list = repo.findPaymentsByCustomer('cus_1');
    expect(list).toEqual([p1, p3]);
  });

  test('findRefundsByPayment returns all refunds linked to a payment', () => {
    const r1 = { id: 'ref_1', paymentId: 'pay_1', amount: 500 };
    const r2 = { id: 'ref_2', paymentId: 'pay_1', amount: 200 };
    repo.saveRefund(r1);
    repo.saveRefund(r2);
    const list = repo.findRefundsByPayment('pay_1');
    expect(list).toEqual([r1, r2]);
  });

  test('clear empties all stored data', () => {
    repo.saveCustomer({ id: 'cus_1', name: 'Alice', email: 'alice@example.com' });
    repo.savePayment({ id: 'pay_1', customerId: 'cus_1', amount: 1000 });
    repo.saveRefund({ id: 'ref_1', paymentId: 'pay_1', amount: 500 });

    repo.clear();

    expect(repo.findCustomerById('cus_1')).toBeNull();
    expect(repo.findPaymentById('pay_1')).toBeNull();
    expect(repo.findRefundsByPayment('pay_1')).toEqual([]);
  });
});
