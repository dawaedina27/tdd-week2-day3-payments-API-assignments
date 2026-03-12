class FakePaymentRepo {
  constructor() {
    this.clear();
  }

  clear() {
    this.customers = new Map();
    this.payments = new Map();
    this.refunds = new Map();
  }

  saveCustomer(customer) {
    this.customers.set(customer.id, customer);
    return customer;
  }

  findCustomerById(id) {
    return this.customers.get(id) || null;
  }

  findCustomerByEmail(email) {
    for (const customer of this.customers.values()) {
      if (customer.email === email) {
        return customer;
      }
    }
    return null;
  }

  savePayment(payment) {
    this.payments.set(payment.id, payment);
    return payment;
  }

  findPaymentById(id) {
    return this.payments.get(id) || null;
  }

  findPaymentsByCustomer(customerId) {
    return Array.from(this.payments.values()).filter(
      (payment) => payment.customerId === customerId
    );
  }

  findAllPayments() {
    return Array.from(this.payments.values());
  }

  saveRefund(refund) {
    this.refunds.set(refund.id, refund);
    return refund;
  }

  findRefundById(id) {
    return this.refunds.get(id) || null;
  }

  findRefundsByPayment(paymentId) {
    return Array.from(this.refunds.values()).filter(
      (refund) => refund.paymentId === paymentId
    );
  }
}

module.exports = FakePaymentRepo;
