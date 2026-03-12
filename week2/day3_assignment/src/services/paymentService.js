const {
  validateAmount,
  validateCurrency,
  validateEmail,
  generateId,
} = require('../utils/validators');
const logger = require('../utils/logger');

const STATUS = {
  PENDING: 'pending',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
};

class PaymentService {
  constructor(repo) {
    this.repo = repo;
  }

  async createCustomer(name, email) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed || trimmed.length > 100) {
      throw new Error('Name is required');
    }

    if (!validateEmail(email)) {
      throw new Error('Invalid email');
    }

    const existing = await this.repo.findCustomerByEmail(email);
    if (existing) {
      throw new Error('Email already exists');
    }

    const customer = {
      id: generateId('cus'),
      name: trimmed,
      email,
    };

    return this.repo.saveCustomer(customer);
  }

  async createPayment(customerId, amount, currency) {
    const customer = await this.repo.findCustomerById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    // Amount validation is reused by createPayment/refund.
    this._validateAmountOrThrow(amount);

    if (!validateCurrency(currency)) {
      throw new Error('Invalid currency');
    }

    const payment = {
      id: generateId('pay'),
      customerId,
      amount,
      currency,
      status: STATUS.PENDING,
    };

    return this.repo.savePayment(payment);
  }

  async capture(paymentId) {
    const payment = await this.repo.findPaymentById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    // Only pending -> succeeded is allowed.
    this._transitionStatus(payment, STATUS.SUCCEEDED, 'Cannot capture');
    return this.repo.savePayment(payment);
  }

  async fail(paymentId) {
    const payment = await this.repo.findPaymentById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    // Only pending -> failed is allowed.
    this._transitionStatus(payment, STATUS.FAILED, 'Cannot fail');
    logger.warn(`Payment failed: ${payment.id}`);
    return this.repo.savePayment(payment);
  }

  async refund(paymentId, amount) {
    const payment = await this.repo.findPaymentById(paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== STATUS.SUCCEEDED) {
      throw new Error('Cannot refund');
    }

    this._validateAmountOrThrow(amount);

    const existingRefunds = await this.repo.findRefundsByPayment(paymentId);
    // Enforce cumulative refund limit across multiple partial refunds.
    const refundedSoFar = existingRefunds.reduce((sum, r) => sum + r.amount, 0);
    if (refundedSoFar + amount > payment.amount) {
      throw new Error('Refund exceeds payment amount');
    }

    const refund = {
      id: generateId('ref'),
      paymentId,
      amount,
      status: STATUS.SUCCEEDED,
    };

    return this.repo.saveRefund(refund);
  }

  async getPayment(id) {
    return this.repo.findPaymentById(id);
  }

  async getCustomer(id) {
    return this.repo.findCustomerById(id);
  }

  async getPaymentsForCustomer(customerId) {
    const customer = await this.repo.findCustomerById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }
    return this.repo.findPaymentsByCustomer(customerId);
  }

  async listPayments(customerId) {
    if (customerId) {
      return this.getPaymentsForCustomer(customerId);
    }
    return this.repo.findAllPayments();
  }

  async getRefund(id) {
    return this.repo.findRefundById(id);
  }

  _validateAmountOrThrow(amount) {
    if (!validateAmount(amount)) {
      throw new Error('Invalid amount');
    }
  }

  _transitionStatus(payment, nextStatus, errorMessage) {
    if (payment.status !== STATUS.PENDING) {
      throw new Error(errorMessage);
    }
    // Mutate the stored payment object to reflect new state.
    payment.status = nextStatus;
  }
}

module.exports = PaymentService;
module.exports.STATUS = STATUS;
