import { NextFunction, Request, Response } from "express";
import {
  addItemToCart,
  getCartWithTotal,
  removeItemFromCart
} from "modules/cart/cart.service";

type AuthedRequest = Request & { userId?: string };

export async function addItemHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { productId, quantity } = req.body as {
    productId?: string;
    quantity?: number;
  };

  if (!productId || typeof productId !== "string") {
    return res.status(400).json({ message: "productId is required" });
  }

  if (typeof quantity !== "number" || !Number.isInteger(quantity)) {
    return res
      .status(400)
      .json({ message: "quantity must be a positive integer" });
  }

  try {
    const cart = await addItemToCart(userId, { productId, quantity });
    res.json(cart);
  } catch (error) {
    next(error);
  }
}

export async function getCartHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const cart = await getCartWithTotal(userId);
    res.json(cart);
  } catch (error) {
    next(error);
  }
}

export async function removeItemHandler(
  req: AuthedRequest & Request<{ productId: string }>,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { productId } = req.params;

  try {
    const cart = await removeItemFromCart(userId, productId);
    res.json(cart);
  } catch (error) {
    next(error);
  }
}
