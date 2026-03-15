import { NextFunction, Request, Response } from "express";
import {
  createOrderForUser,
  listOrdersForUser,
  OrderItemInput
} from "modules/orders/orders.service";

type AuthedRequest = Request & { userId?: string };

export async function createOrderHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { items } = req.body as { items?: OrderItemInput[] };

  if (!Array.isArray(items) || items.length === 0) {
    return res
      .status(400)
      .json({ message: "items must be a non-empty array" });
  }

  for (const item of items) {
    if (
      !item.productId ||
      typeof item.productId !== "string" ||
      typeof item.quantity !== "number"
    ) {
      return res.status(400).json({
        message:
          "Each item must have productId (string) and quantity (number)"
      });
    }
  }

  try {
    const order = await createOrderForUser(userId, items);
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
}

export async function listOrdersHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const orders = await listOrdersForUser(userId);
    res.json(orders);
  } catch (error) {
    next(error);
  }
}

