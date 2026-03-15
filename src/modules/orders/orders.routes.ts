import { Router } from "express";
import { authMiddleware } from "middlewares/auth.middleware";
import { idempotencyMiddleware } from "middlewares/idempotency.middleware";
import {
  createOrderHandler,
  listOrdersHandler
} from "modules/orders/orders.controller";

const router = Router();

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Create an order from a list of items
 *     description: |
 *       Requires an `Idempotency-Key` header to prevent duplicate orders.
 *       Acquires Redis inventory locks, runs inside a Prisma transaction, and enqueues email + analytics jobs.
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Unique key per request to prevent duplicates
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOrderRequest'
 *     responses:
 *       201:
 *         description: Order created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         description: Validation error or empty cart
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Inventory lock conflict — product being purchased by another user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/", authMiddleware, idempotencyMiddleware, createOrderHandler);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: List orders for the authenticated user
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Array of the user's orders
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Order'
 */
router.get("/", authMiddleware, listOrdersHandler);

export const ordersRouter = router;
