import { Router } from "express";
import { requireAdmin } from "middlewares/admin.middleware";
import {
  adminCreateProductHandler,
  adminGetProductHandler,
  adminUpdateProductHandler,
  adminDeleteProductHandler,
  adminListProductsHandler,
  adminCreateVariantHandler,
  adminUpdateVariantHandler,
  adminDeleteVariantHandler,
  adminAddProductImageHandler,
  adminDeleteProductImageHandler,
  adminReorderProductImagesHandler,
  adminListOrdersHandler,
  adminGetOrderHandler,
  adminUpdateOrderStatusHandler,
  adminGetOrderTimelineHandler,
  adminListUsersHandler,
  adminGetUserHandler,
  adminUpdateUserStatusHandler,
  adminGetUserActivityHandler,
  adminSetUserRoleHandler,
  adminDashboardHandler,
  adminRevenueTrendHandler,
  adminSalesTrendHandler,
  adminTopProductsHandler
} from "modules/admin/admin.controller";

const router = Router();

router.use(requireAdmin);

// ── Products ──────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/products:
 *   get:
 *     summary: List all products (paginated)
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated product list with variants and images
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductListResponse'
 */
router.get("/products", adminListProductsHandler);

/**
 * @swagger
 * /admin/products:
 *   post:
 *     summary: Create a new product
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateProductRequest'
 *     responses:
 *       201:
 *         description: Product created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/products", adminCreateProductHandler);

/**
 * @swagger
 * /admin/products/{id}:
 *   get:
 *     summary: Get a single product with variants and images
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Product details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/products/:id", adminGetProductHandler);

/**
 * @swagger
 * /admin/products/{id}:
 *   put:
 *     summary: Update a product
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateProductRequest'
 *     responses:
 *       200:
 *         description: Updated product
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put("/products/:id", adminUpdateProductHandler);

/**
 * @swagger
 * /admin/products/{id}:
 *   delete:
 *     summary: Delete a product (cascades variants and images)
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Deleted
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete("/products/:id", adminDeleteProductHandler);

// ── Product Variants ──────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/products/{productId}/variants:
 *   post:
 *     summary: Add a variant to a product
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, sku, price, stock]
 *             properties:
 *               name: { type: string, example: "Size XL" }
 *               sku: { type: string, example: "SHOES-XL-001" }
 *               price: { type: number, example: 3199 }
 *               stock: { type: integer, example: 25 }
 *     responses:
 *       201:
 *         description: Variant created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductVariant'
 *       409:
 *         description: SKU already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/products/:productId/variants", adminCreateVariantHandler);

/**
 * @swagger
 * /admin/variants/{id}:
 *   put:
 *     summary: Update a product variant
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               price: { type: number }
 *               stock: { type: integer }
 *     responses:
 *       200:
 *         description: Variant updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductVariant'
 *       404:
 *         description: Variant not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put("/variants/:id", adminUpdateVariantHandler);

/**
 * @swagger
 * /admin/variants/{id}:
 *   delete:
 *     summary: Delete a product variant
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Deleted
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete("/variants/:id", adminDeleteVariantHandler);

// ── Product Images ────────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/products/{productId}/images:
 *   post:
 *     summary: Add an image to a product
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [url]
 *             properties:
 *               url: { type: string, format: uri }
 *               altText: { type: string }
 *               position: { type: integer, default: 0 }
 *     responses:
 *       201:
 *         description: Image added
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProductImage'
 */
router.post("/products/:productId/images", adminAddProductImageHandler);

/**
 * @swagger
 * /admin/images/{id}:
 *   delete:
 *     summary: Delete a product image
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Deleted
 *       404:
 *         description: Not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete("/images/:id", adminDeleteProductImageHandler);

/**
 * @swagger
 * /admin/products/images/reorder:
 *   patch:
 *     summary: Reorder product images by position
 *     tags: [Admin — Products]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [images]
 *             properties:
 *               images:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [id, position]
 *                   properties:
 *                     id: { type: string, format: uuid }
 *                     position: { type: integer }
 *     responses:
 *       200:
 *         description: Images reordered
 */
router.patch("/products/images/reorder", adminReorderProductImagesHandler);

// ── Orders ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/orders:
 *   get:
 *     summary: List all orders (paginated)
 *     tags: [Admin — Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated order list
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/PaginationMeta'
 *                 - type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Order'
 */
router.get("/orders", adminListOrdersHandler);

/**
 * @swagger
 * /admin/orders/{id}:
 *   get:
 *     summary: Get a single order with items, payment, and timeline
 *     tags: [Admin — Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Order details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       404:
 *         description: Order not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/orders/:id", adminGetOrderHandler);

/**
 * @swagger
 * /admin/orders/{id}/status:
 *   patch:
 *     summary: Update an order's status
 *     description: |
 *       Validates the transition against the order state machine before applying.
 *       Also appends an `OrderTimeline` entry for the status change.
 *     tags: [Admin — Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 $ref: '#/components/schemas/OrderStatus'
 *               note:
 *                 type: string
 *                 description: Optional note to attach to the timeline entry
 *     responses:
 *       200:
 *         description: Status updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         description: Invalid status value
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
 *       422:
 *         description: Invalid state transition
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/orders/:id/status", adminUpdateOrderStatusHandler);

/**
 * @swagger
 * /admin/orders/{id}/timeline:
 *   get:
 *     summary: Get the timeline of status changes for an order
 *     tags: [Admin — Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Ordered list of timeline events
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/OrderTimeline'
 */
router.get("/orders/:id/timeline", adminGetOrderTimelineHandler);

// ── Users ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: List all users (paginated)
 *     tags: [Admin — Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated user list
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserListResponse'
 */
router.get("/users", adminListUsersHandler);

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     summary: Get a user with their full order history
 *     tags: [Admin — Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: User details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/users/:id", adminGetUserHandler);

/**
 * @swagger
 * /admin/users/{id}/status:
 *   patch:
 *     summary: Enable or disable a user account
 *     tags: [Admin — Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isActive]
 *             properties:
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Account status updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/users/:id/status", adminUpdateUserStatusHandler);

/**
 * @swagger
 * /admin/users/{id}/activity:
 *   get:
 *     summary: Get recent order and cart activity for a user
 *     tags: [Admin — Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: days
 *         description: Lookback window in days (1–90, default 30)
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: User activity
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 cartItems:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CartItem'
 */
router.get("/users/:id/activity", adminGetUserActivityHandler);

/**
 * @swagger
 * /admin/users/{id}/role:
 *   patch:
 *     summary: Change a user's role (CUSTOMER ↔ ADMIN)
 *     tags: [Admin — Users]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role:
 *                 $ref: '#/components/schemas/UserRole'
 *     responses:
 *       200:
 *         description: Role updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.patch("/users/:id/role", adminSetUserRoleHandler);

// ── Analytics ─────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /admin/analytics/dashboard:
 *   get:
 *     summary: High-level dashboard metrics
 *     tags: [Admin — Analytics]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard analytics
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DashboardAnalytics'
 */
router.get("/analytics/dashboard", adminDashboardHandler);

/**
 * @swagger
 * /admin/analytics/revenue:
 *   get:
 *     summary: Day-by-day revenue trend
 *     tags: [Admin — Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         description: Lookback window in days (1–365, default 30)
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: Revenue per day
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/RevenueTrendItem'
 */
router.get("/analytics/revenue", adminRevenueTrendHandler);

/**
 * @swagger
 * /admin/analytics/sales:
 *   get:
 *     summary: Daily order count and conversion rate trend
 *     tags: [Admin — Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         description: Lookback window in days (1–365, default 30)
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: Sales trend data
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/SalesTrendItem'
 */
router.get("/analytics/sales", adminSalesTrendHandler);

/**
 * @swagger
 * /admin/analytics/top-products:
 *   get:
 *     summary: Top products by units sold and revenue
 *     tags: [Admin — Analytics]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         description: Number of products to return (1–50, default 10)
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Top products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/TopProduct'
 */
router.get("/analytics/top-products", adminTopProductsHandler);

export const adminRouter = router;
