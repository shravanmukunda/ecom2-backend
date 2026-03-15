import { NextFunction, Request, Response } from "express";
import { OrderStatus, Role } from "@prisma/client";
import {
  adminAddProductImage,
  adminCreateProduct,
  adminCreateVariant,
  adminDeleteProduct,
  adminDeleteProductImage,
  adminDeleteVariant,
  adminGetDashboard,
  adminGetOrder,
  adminGetOrderTimeline,
  adminGetProduct,
  adminGetRevenueTrend,
  adminGetSalesTrend,
  adminGetTopProducts,
  adminGetUser,
  adminGetUserActivity,
  adminListOrders,
  adminListProducts,
  adminListUsers,
  adminReorderProductImages,
  adminSetUserRole,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUpdateUserStatus,
  adminUpdateVariant
} from "modules/admin/admin.service";

const ALL_ORDER_STATUSES = Object.values(OrderStatus);
const ALL_ROLES = Object.values(Role);

function parsePage(query: Request["query"]) {
  return {
    page: Math.max(1, Number(query.page ?? 1)),
    pageSize: Math.min(100, Math.max(1, Number(query.pageSize ?? 20)))
  };
}

// ─── Products ──────────────────────────────────────────────────────────────────

export async function adminCreateProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { name, description, price, stock } = req.body as {
    name?: string; description?: string; price?: number; stock?: number;
  };

  if (!name || typeof price !== "number" || typeof stock !== "number") {
    return res.status(400).json({ message: "name, price, and stock are required" });
  }
  if (price < 0 || stock < 0) {
    return res.status(400).json({ message: "price and stock must be non-negative" });
  }

  try {
    const data: { name: string; description?: string; price: number; stock: number } = { name, price, stock };
    if (description !== undefined) data.description = description;
    res.status(201).json(await adminCreateProduct(data));
  } catch (error) { next(error); }
}

export async function adminGetProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const product = await adminGetProduct(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) { next(error); }
}

export async function adminUpdateProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { name, description, price, stock } = req.body as {
    name?: string; description?: string; price?: number; stock?: number;
  };

  if (price !== undefined && (typeof price !== "number" || price < 0)) {
    return res.status(400).json({ message: "price must be a non-negative number" });
  }
  if (stock !== undefined && (typeof stock !== "number" || !Number.isInteger(stock) || stock < 0)) {
    return res.status(400).json({ message: "stock must be a non-negative integer" });
  }

  try {
    const data: { name?: string; description?: string; price?: number; stock?: number } = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (price !== undefined) data.price = price;
    if (stock !== undefined) data.stock = stock;

    res.json(await adminUpdateProduct(req.params.id, data));
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Product not found" });
    next(error);
  }
}

export async function adminDeleteProductHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    await adminDeleteProduct(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Product not found" });
    next(error);
  }
}

export async function adminListProductsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { page, pageSize } = parsePage(req.query);
  try {
    res.json(await adminListProducts(page, pageSize));
  } catch (error) { next(error); }
}

// ─── Product Variants ─────────────────────────────────────────────────────────

export async function adminCreateVariantHandler(
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction
) {
  const { name, sku, price, stock } = req.body as {
    name?: string; sku?: string; price?: number; stock?: number;
  };

  if (!name || !sku || typeof price !== "number" || typeof stock !== "number") {
    return res.status(400).json({ message: "name, sku, price, and stock are required" });
  }

  try {
    res.status(201).json(await adminCreateVariant({
      productId: req.params.productId, name, sku, price, stock
    }));
  } catch (error: any) {
    if (error?.code === "P2002") return res.status(409).json({ message: "SKU already exists" });
    next(error);
  }
}

export async function adminUpdateVariantHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { name, price, stock } = req.body as {
    name?: string; price?: number; stock?: number;
  };

  try {
    const data: { name?: string; price?: number; stock?: number } = {};
    if (name !== undefined) data.name = name;
    if (price !== undefined) data.price = price;
    if (stock !== undefined) data.stock = stock;
    res.json(await adminUpdateVariant(req.params.id, data));
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Variant not found" });
    next(error);
  }
}

export async function adminDeleteVariantHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    await adminDeleteVariant(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Variant not found" });
    next(error);
  }
}

// ─── Product Images ───────────────────────────────────────────────────────────

export async function adminAddProductImageHandler(
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction
) {
  const { url, altText, position } = req.body as {
    url?: string; altText?: string; position?: number;
  };

  if (!url || typeof url !== "string") {
    return res.status(400).json({ message: "url is required" });
  }

  try {
    const data: { productId: string; url: string; altText?: string; position?: number } = {
      productId: req.params.productId,
      url
    };
    if (altText !== undefined) data.altText = altText;
    if (position !== undefined) data.position = position;

    res.status(201).json(await adminAddProductImage(data));
  } catch (error) { next(error); }
}

export async function adminDeleteProductImageHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    await adminDeleteProductImage(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Image not found" });
    next(error);
  }
}

export async function adminReorderProductImagesHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { images } = req.body as { images?: { id: string; position: number }[] };

  if (!Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ message: "images array is required" });
  }

  try {
    await adminReorderProductImages(images);
    res.json({ message: "Images reordered" });
  } catch (error) { next(error); }
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export async function adminListOrdersHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { page, pageSize } = parsePage(req.query);
  try {
    res.json(await adminListOrders(page, pageSize));
  } catch (error) { next(error); }
}

export async function adminGetOrderHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const order = await adminGetOrder(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) { next(error); }
}

export async function adminUpdateOrderStatusHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { status, note } = req.body as { status?: string; note?: string };

  if (!status || !ALL_ORDER_STATUSES.includes(status as OrderStatus)) {
    return res.status(400).json({
      message: `status must be one of: ${ALL_ORDER_STATUSES.join(", ")}`
    });
  }

  try {
    const order = await adminUpdateOrderStatus(
      req.params.id,
      status as OrderStatus,
      note
    );
    res.json(order);
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "Order not found" });
    next(error);
  }
}

export async function adminGetOrderTimelineHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    res.json(await adminGetOrderTimeline(req.params.id));
  } catch (error) { next(error); }
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function adminListUsersHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const { page, pageSize } = parsePage(req.query);
  try {
    res.json(await adminListUsers(page, pageSize));
  } catch (error) { next(error); }
}

export async function adminGetUserHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await adminGetUser(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) { next(error); }
}

export async function adminUpdateUserStatusHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { isActive } = req.body as { isActive?: boolean };

  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "isActive (boolean) is required" });
  }

  try {
    res.json(await adminUpdateUserStatus(req.params.id, isActive));
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "User not found" });
    next(error);
  }
}

export async function adminGetUserActivityHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const days = Math.min(90, Math.max(1, Number(req.query.days ?? 30)));

  try {
    res.json(await adminGetUserActivity(req.params.id, days));
  } catch (error) { next(error); }
}

export async function adminSetUserRoleHandler(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  const { role } = req.body as { role?: string };

  if (!role || !ALL_ROLES.includes(role as Role)) {
    return res.status(400).json({ message: `role must be one of: ${ALL_ROLES.join(", ")}` });
  }

  try {
    res.json(await adminSetUserRole(req.params.id, role as Role));
  } catch (error: any) {
    if (error?.code === "P2025") return res.status(404).json({ message: "User not found" });
    next(error);
  }
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function adminDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    res.json(await adminGetDashboard());
  } catch (error) { next(error); }
}

export async function adminRevenueTrendHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const days = Math.min(365, Math.max(1, Number(req.query.days ?? 30)));
  try {
    res.json(await adminGetRevenueTrend(days));
  } catch (error) { next(error); }
}

export async function adminSalesTrendHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const days = Math.min(365, Math.max(1, Number(req.query.days ?? 30)));
  try {
    res.json(await adminGetSalesTrend(days));
  } catch (error) { next(error); }
}

export async function adminTopProductsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 10)));
  try {
    res.json(await adminGetTopProducts(limit));
  } catch (error) { next(error); }
}
