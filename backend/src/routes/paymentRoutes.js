const express = require('express');
const router = express.Router();
const PaymentService = require('../services/paymentService');
const { authenticate } = require('../middleware/auth');
const { inMemoryDb } = require('../db/connection');

// Process Sandbox Payment
router.post('/process', authenticate, async (req, res, next) => {
  try {
    const { amount, currency = 'USD', cardToken = 'tok_visa_success', idempotencyKey } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_AMOUNT', message: 'Amount must be greater than zero' }
      });
    }

    const payment = await PaymentService.processPayment({
      amount,
      currency,
      cardToken,
      idempotencyKey
    });

    res.json({
      success: payment.status === 'SUCCEEDED',
      data: payment
    });
  } catch (err) {
    next(err);
  }
});

// Simulated Webhook Endpoint (Assessment 08: Webhook verification & Idempotency)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const signature = req.headers['stripe-signature'] || req.headers['x-webhook-signature'];
    const payload = req.body;

    // Verify signature
    const isValid = PaymentService.verifyWebhookSignature(payload, signature);
    if (!isValid && process.env.NODE_ENV === 'production') {
      return res.status(400).json({ success: false, error: 'Invalid webhook signature' });
    }

    // Process event e.g. payment_intent.succeeded
    res.json({ received: true, event: payload?.type || 'payment.succeeded' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
