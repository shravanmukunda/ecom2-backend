import express, { Router } from "express";
import { authMiddleware } from "middlewares/auth.middleware";
import {
  createPaymentIntentHandler,
  webhookHandler
} from "modules/payments/payment.controller";

const router = Router();

/**
 * @swagger
 * /payments/create-intent:
 *   post:
 *     summary: Create a Razorpay payment intent for an order
 *     description: |
 *       Calculates the order total, creates a Razorpay order, persists a `Payment`
 *       record with status `CREATED`, and returns the Razorpay order details needed
 *       by the frontend SDK.
 *     tags: [Payments]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PaymentIntentRequest'
 *     responses:
 *       201:
 *         description: Payment intent created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaymentIntentResponse'
 *       400:
 *         description: Missing orderId or order not in PENDING_PAYMENT status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Order not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/create-intent", authMiddleware, createPaymentIntentHandler);

/**
 * @swagger
 * /payments/webhook:
 *   post:
 *     summary: Razorpay webhook receiver
 *     description: |
 *       Receives `payment.captured` and `payment.failed` events from Razorpay.
 *       Verifies the HMAC-SHA256 signature using the `X-Razorpay-Signature` header.
 *
 *       - **payment.captured** → confirms inventory reservation, updates order to `PAID`,
 *         enqueues confirmation email and analytics job.
 *       - **payment.failed** → releases inventory reservation, updates order to `FAILED`.
 *
 *       The request body **must** be the raw JSON buffer (not parsed) for signature verification.
 *     tags: [Payments]
 *     parameters:
 *       - in: header
 *         name: X-Razorpay-Signature
 *         required: true
 *         schema:
 *           type: string
 *         description: HMAC-SHA256 signature provided by Razorpay
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Raw Razorpay webhook payload
 *     responses:
 *       200:
 *         description: Webhook received
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 received:
 *                   type: boolean
 *       400:
 *         description: Invalid signature
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  webhookHandler
);

export const paymentRouter = router;
