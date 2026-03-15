import { NextFunction, Request, Response } from "express";
import { checkout } from "modules/checkout/checkout.service";

type AuthedRequest = Request & { userId?: string };

export async function checkoutHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const order = await checkout(userId);
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
}
