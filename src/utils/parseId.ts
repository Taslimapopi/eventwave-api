import { AppError } from "./AppError";

const MAX_INT = 2147483647; // Postgres INTEGER er max

export const parseId = (value: unknown): number => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError("Invalid id", 400);
  }
  const id = Number(value);
  if (id < 1 || id > MAX_INT) throw new AppError("Invalid id", 400);
  return id;
};
