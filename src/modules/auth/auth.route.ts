import { Router } from "express";
import { validateBody } from "../../middleware/validate.middleware";
import { loginSchema, signupSchema } from "./auth.validate";
import { login, signup } from "./auth.controller";

const authRoute = Router();

authRoute.post("/signup", validateBody(signupSchema), signup);
authRoute.post("/login", validateBody(loginSchema), login);

export default authRoute;
