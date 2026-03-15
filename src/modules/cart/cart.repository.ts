import { prisma } from "config/prisma";

export async function findCartByUserId(userId: string) {
  return prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          cart: false
        }
      }
    }
  });
}

export async function findCartWithItems(userId: string) {
  return prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          cart: false
        }
      }
    }
  });
}

export async function createCart(userId: string) {
  return prisma.cart.create({
    data: { userId },
    include: { items: true }
  });
}

export async function findCartItem(cartId: string, productId: string) {
  return prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId, productId } }
  });
}

export async function upsertCartItem(
  cartId: string,
  productId: string,
  quantity: number
) {
  return prisma.cartItem.upsert({
    where: { cartId_productId: { cartId, productId } },
    update: { quantity },
    create: { cartId, productId, quantity }
  });
}

export async function deleteCartItem(cartId: string, productId: string) {
  return prisma.cartItem.delete({
    where: { cartId_productId: { cartId, productId } }
  });
}

export async function findProductById(id: string) {
  return prisma.product.findUnique({ where: { id } });
}
