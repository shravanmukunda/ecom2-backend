import { NextFunction, Request, Response } from "express";
import { loginUser, registerUser } from "modules/auth/auth.service";

export async function register(
 req: Request,
 res: Response,
 next: NextFunction
) {
 const { email, password } = req.body as {
   email?: string;
   password?: string;
 };

 if (!email || !password) {
   return res.status(400).json({ message: "Email and password are required" });
 }

 try {
   const user = await registerUser(email, password);
   res.status(201).json({ id: user.id, email: user.email });
 } catch (error) {
   next(error);
 }
}

export async function login(
 req: Request,
 res: Response,
 next: NextFunction
) {
 const { email, password } = req.body as {
   email?: string;
   password?: string;
 };

 if (!email || !password) {
   return res.status(400).json({ message: "Email and password are required" });
 }

 try {
   const result = await loginUser(email, password);
   res.json(result);
 } catch (error) {
   next(error);
 }
}
