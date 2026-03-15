import { Request, Response, NextFunction } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { prisma } from "config/prisma";
import { verifyToken } from "utils/jwt";

declare module "express-serve-static-core" {
  interface Request {
    userRole?: string;
  }
}

/**
 * requireAdmin middleware:
 *  1. Verifies the JWT from the Authorization header.
 *  2. Loads the user from the database.
 *  3. Checks role === "ADMIN".
 *  4. Returns 401 / 403 on failure; calls next() on success.
 */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "Authorization header missing" });
  }

  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Invalid authorization format" });
  }

  let decoded: JwtPayload;

  try {
    const result = verifyToken(token);

    if (typeof result === "string" || !(result as JwtPayload).userId) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    decoded = result as JwtPayload;
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId as string },
      select: { id: true, role: true }
    });

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (user.role !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden: admin access only" });
    }

    req.userId = user.id;
    req.userRole = user.role;
    next();
  } catch (error) {
    next(error);
  }
}
