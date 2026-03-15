import { IUser } from "models/user.model";

export const createNewUser = async (name: string): Promise<IUser> => {
  throw new Error("createNewUser is not implemented. Connect this to Postgres.");
};

export const getNewUser = async (name?: string): Promise<IUser[]> => {
  throw new Error("getNewUser is not implemented. Connect this to Postgres.");
};

