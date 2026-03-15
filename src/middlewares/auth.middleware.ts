import { Request, Response, NextFunction } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { verifyToken } from "utils/jwt";

declare module "express-serve-static-core" {
 interface Request {
   userId?: string;
 }
}

export function authMiddleware(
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

  try {
   const decoded = verifyToken(token);

   if (typeof decoded === "string" || !(decoded as JwtPayload).userId) {
     return res.status(401).json({ message: "Invalid token payload" });
   }

   req.userId = (decoded as JwtPayload).userId as string;
   next();
  } catch {
   return res.status(401).json({ message: "Invalid token" });
  }
}