import { pool } from "../../config/db";
import type { IUser, UserRole } from "./auth.interface";

export const findUserByEmail = async (email: string) => {
  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],
  );
  return result.rows[0];
};

export const createUser = async (
  name: string,
  email: string,
  hashedPassword: string,
  role: UserRole | undefined,
) => {
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role ?? null],
  );
  return result.rows[0];
};
