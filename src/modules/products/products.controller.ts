import { NextFunction, Request, Response } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct
} from "modules/products/products.service";

export async function createProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { name, description, price, stock } = req.body as {
    name?: string;
    description?: string;
    price?: number;
    stock?: number;
  };

  if (!name || typeof price !== "number" || typeof stock !== "number") {
    return res.status(400).json({
      message: "name, price, and stock are required"
    });
  }

  if (price < 0 || stock < 0) {
    return res
      .status(400)
      .json({ message: "price and stock must be non-negative" });
  }

  try {
    const product = await createProduct({
      name : name ?? "",
      description : description ?? "",
      price : price ?? 0,
      stock : stock ?? 0,
    });
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
}

export async function listProductsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 10);

  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const safePageSize =
    Number.isFinite(pageSize) && pageSize > 0 && pageSize <= 100
      ? pageSize
      : 10;

  try {
    const result = await listProducts(safePage, safePageSize);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { id } = req.params;

  try {
    const product = await getProductById(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
}

export async function updateProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { id } = req.params;
  const { name, description, price, stock } = req.body as {
    name?: string;
    description?: string;
    price?: number;
    stock?: number;
  };

  if (
    price !== undefined &&
    (typeof price !== "number" || Number.isNaN(price) || price < 0)
  ) {
    return res
      .status(400)
      .json({ message: "price must be a non-negative number" });
  }

  if (
    stock !== undefined &&
    (typeof stock !== "number" || !Number.isInteger(stock) || stock < 0)
  ) {
    return res
      .status(400)
      .json({ message: "stock must be a non-negative integer" });
  }

  try {
    const updateData: {
      name?: string;
      description?: string;
      price?: number;
      stock?: number;
    } = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = price;
    if (stock !== undefined) updateData.stock = stock;

    const product = await updateProduct(id, updateData);

    res.json(product);
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({ message: "Product not found" });
    }
    next(error);
  }
}

export async function deleteProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { id } = req.params;

  try {
    await deleteProduct(id);
    res.status(204).send();
  } catch (error: any) {
    if (error?.code === "P2025") {
      return res.status(404).json({ message: "Product not found" });
    }
    next(error);
  }
}

