import bcrypt from "bcrypt";
import { prisma } from "config/prisma";
import { generateToken } from "utils/jwt";

export async function registerUser(email: string, password: string) {
 const hashed = await bcrypt.hash(password, 10);

 return prisma.user.create({
   data: {
     email,
     password: hashed
   }
 });
}

export async function loginUser(email: string, password: string) {
 const user = await prisma.user.findUnique({
   where: { email }
 });

 if (!user) {
   throw new Error("Invalid credentials");
 }

 const valid = await bcrypt.compare(password, user.password);

 if (!valid) {
   throw new Error("Invalid credentials");
 }

 const token = generateToken(user.id);

 return { token };
}