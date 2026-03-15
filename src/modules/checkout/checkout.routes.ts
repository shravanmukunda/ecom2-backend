import { Router } from "express";
import { authMiddleware } from "middlewares/auth.middleware";
import { idempotencyMiddleware } from "middlewares/idempotency.middleware";
import { checkoutHandler } from "modules/checkout/checkout.controller";

const router = Router();

/**
 * @swagger
 * /checkout:
 *   post:
 *     summary: Checkout the current cart
 *     description: |
 *       Full 8-step checkout flow:
 *       1. Validate cart
 *       2. Acquire Redis inventory locks
 *       3. Create order (`PENDING_PAYMENT`)
 *       4. Create order items
 *       5. Reserve inventory (does **not** decrement stock yet)
 *       6. Clear cart
 *       7. Enqueue checkout-pending email
 *       8. Release locks
 *
 *       Requires an `Idempotency-Key` header to prevent duplicate checkouts.
 *     tags: [Checkout]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Unique key per checkout attempt
 *     responses:
 *       201:
 *         description: Order created with status PENDING_PAYMENT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         description: Cart is empty or invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Inventory lock conflict
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       422:
 *         description: Insufficient stock
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/", authMiddleware, idempotencyMiddleware, checkoutHandler);

export const checkoutRouter = router;
