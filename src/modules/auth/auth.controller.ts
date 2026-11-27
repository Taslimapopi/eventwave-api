import type { Request, RequestHandler, Response } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { loginUser, signupUser } from "./auth.service";

export const signup: RequestHandler = async (req: Request, res: Response) => {
  const user = await signupUser(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};

export const login: RequestHandler = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const data = await loginUser(email, password);
  sendResponse(res, 200, "Login successful", data);
};
