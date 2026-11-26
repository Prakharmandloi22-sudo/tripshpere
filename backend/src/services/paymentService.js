const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

// Idempotency cache for payment requests
const idempotencyStore = new Map();

class PaymentService {
  /**
   * Process payment through sandbox provider with simulated real-world scenarios
   */
  static async processPayment({
    amount,
    currency = 'USD',
    paymentMethod = 'CARD',
    cardToken = 'tok_visa_success',
    idempotencyKey
  }) {
    // Check Idempotency Key
    if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
      return idempotencyStore.get(idempotencyKey);
    }

    const providerTransactionId = `ch_sandbox_${uuidv4().substring(0, 18)}`;

    let status = 'SUCCEEDED';
    let failureReason = null;
    let cardLastFour = '4242';

    // Simulated sandbox cards
    if (cardToken === 'tok_chargeDeclined' || cardToken === 'card_declined') {
      status = 'FAILED';
      failureReason = 'Card was declined by issuing bank (insufficient funds / fraud suspect)';
      cardLastFour = '0002';
    } else if (cardToken === 'tok_expiredCard') {
      status = 'FAILED';
      failureReason = 'Card has expired';
      cardLastFour = '0003';
    } else if (cardToken === 'tok_insufficientFunds') {
      status = 'FAILED';
      failureReason = 'Insufficient funds in customer account';
      cardLastFour = '9995';
    } else if (cardToken === 'tok_amex') {
      cardLastFour = '0005';
    }

    const record = {
      id: uuidv4(),
      providerTransactionId,
      provider: 'SANDBOX_STRIPE',
      amount,
      currency,
      status,
      paymentMethod,
      cardLastFour,
      failureReason,
      createdAt: new Date()
    };

    if (idempotencyKey) {
      idempotencyStore.set(idempotencyKey, record);
    }

    return record;
  }

  /**
   * Verify simulated webhook signature
   */
  static verifyWebhookSignature(payload, signatureHeader, secret = 'whsec_tripsphere_sandbox_secret') {
    if (!signatureHeader) return false;
    const computed = crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
    return computed === signatureHeader;
  }
}

module.exports = PaymentService;
