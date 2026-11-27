import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../config/env";
import { AppError } from "../../utils/AppError";
import { createUser, findUserByEmail } from "./auth.repository";
import type { UserRole } from "./auth.interface";

const SALT_ROUNDS = 10;

export const signupUser = async (payload: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}) => {
  const existing = await findUserByEmail(payload.email);
  if (existing) throw new AppError("Email already registered", 409);

  const hashed = await bcrypt.hash(payload.password, SALT_ROUNDS);
  return createUser(payload.name, payload.email, hashed, payload.role);
};

export const loginUser = async (email: string, password: string) => {
  const user = await findUserByEmail(email);

  const isMatch = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !isMatch) throw new AppError("Invalid email or password", 401);

  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as jwt.SignOptions["expiresIn"],
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};
