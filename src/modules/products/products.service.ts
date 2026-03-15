import { prisma } from "config/prisma";
import {
  getCache,
  invalidateCacheByPattern,
  setCache
} from "utils/cache";

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  stock: number;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
}

const PRODUCTS_CACHE_TTL = 60;

function productListCacheKey(page: number, pageSize: number) {
  return `products:page:${page}:limit:${pageSize}`;
}

async function invalidateProductListCache() {
  await invalidateCacheByPattern("products:page:*");
}

// ─── Service functions ────────────────────────────────────────────────────────

export async function createProduct(data: CreateProductInput) {
  const product = await prisma.product.create({ data });
  await invalidateProductListCache();
  return product;
}

export interface ProductListResult {
  items: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    stock: number;
    createdAt: Date;
  }[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listProducts(
  page: number,
  pageSize: number
): Promise<ProductListResult> {
  const cacheKey = productListCacheKey(page, pageSize);

  // 1. Check Redis cache
  const cached = await getCache<ProductListResult>(cacheKey);
  if (cached) {
    return cached;
  }

  // 2. Cache miss — query database
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" }
    }),
    prisma.product.count()
  ]);

  const result: ProductListResult = {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize)
  };

  // 3. Store result in Redis with TTL
  await setCache(cacheKey, result, PRODUCTS_CACHE_TTL);

  return result;
}

export async function getProductById(id: string) {
  return prisma.product.findUnique({ where: { id } });
}

export async function updateProduct(id: string, data: UpdateProductInput) {
  const product = await prisma.product.update({
    where: { id },
    data
  });
  await invalidateProductListCache();
  return product;
}

export async function deleteProduct(id: string) {
  await prisma.product.delete({ where: { id } });
  await invalidateProductListCache();
}
