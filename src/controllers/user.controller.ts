import { Request, Response, NextFunction } from "express";
import { createNewUser, getNewUser } from "services/user.service";

export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name } = req.body as { name: string };
    const user = await createNewUser(name);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name } = req.query as { name?: string };
    const users = await getNewUser(name);
    res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};
