import {
  createCart,
  deleteCartItem,
  findCartWithItems,
  findProductById,
  upsertCartItem
} from "modules/cart/cart.repository";

export interface CartItemInput {
  productId: string;
  quantity: number;
}

export interface CartItemWithPrice {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CartWithTotal {
  id: string;
  userId: string;
  items: CartItemWithPrice[];
  total: number;
}

async function getOrCreateCart(userId: string) {
  const existing = await findCartWithItems(userId);
  if (existing) return existing;
  return createCart(userId);
}

export async function addItemToCart(
  userId: string,
  input: CartItemInput
): Promise<CartWithTotal> {
  const { productId, quantity } = input;

  if (quantity <= 0) {
    throw new Error("Quantity must be positive");
  }

  const product = await findProductById(productId);

  if (!product) {
    throw new Error("Product not found");
  }

  if (product.stock < quantity) {
    throw new Error(`Insufficient stock. Available: ${product.stock}`);
  }

  const cart = await getOrCreateCart(userId);

  await upsertCartItem(cart.id, productId, quantity);

  return getCartWithTotal(userId);
}

export async function getCartWithTotal(userId: string): Promise<CartWithTotal> {
  const cart = await getOrCreateCart(userId);

  const itemsWithPrice: CartItemWithPrice[] = await Promise.all(
    cart.items.map(async (item) => {
      const product = await findProductById(item.productId);
      const unitPrice = product?.price ?? 0;
      return {
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        subtotal: unitPrice * item.quantity
      };
    })
  );

  const total = itemsWithPrice.reduce((sum, item) => sum + item.subtotal, 0);

  return {
    id: cart.id,
    userId: cart.userId,
    items: itemsWithPrice,
    total
  };
}

export async function removeItemFromCart(
  userId: string,
  productId: string
): Promise<CartWithTotal> {
  const cart = await findCartWithItems(userId);

  if (!cart) {
    throw new Error("Cart not found");
  }

  const item = cart.items.find((i) => i.productId === productId);

  if (!item) {
    throw new Error("Item not found in cart");
  }

  await deleteCartItem(cart.id, productId);

  return getCartWithTotal(userId);
}
