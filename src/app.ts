import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { authRouter } from "modules/auth/auth.routes";
import { productsRouter } from "modules/products/products.routes";
import { ordersRouter } from "modules/orders/orders.routes";
import { cartRouter } from "modules/cart/cart.routes";
import { checkoutRouter } from "modules/checkout/checkout.routes";
import { paymentRouter } from "modules/payments/payment.routes";
import { adminRouter } from "modules/admin/admin.routes";
import { swaggerSpec } from "config/swagger";

export const app = express();

// Core middleware
app.use(cors());
// Allow Swagger UI inline styles/scripts
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);
app.use(express.json());

// API docs — available at /api-docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api-docs.json", (_req, res) => res.json(swaggerSpec));

// Routes
app.use("/auth", authRouter);
app.use("/products", productsRouter);
app.use("/orders", ordersRouter);
app.use("/cart", cartRouter);
app.use("/checkout", checkoutRouter);
app.use("/payments", paymentRouter);
app.use("/admin", adminRouter);

// Global error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use(
  // `err` must be first param to be recognized as error middleware
  (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err);

    const status = typeof err?.statusCode === "number" ? err.statusCode : 500;
    const message =
      typeof err?.message === "string" ? err.message : "Internal server error";

    res.status(status).json({ message });
  }
);