import type {  SignupUserService } from "./auth.interface";
import bcrypt from "bcrypt"
import { authRepository } from "./auth.repository";
import { AppError } from "../../utils/AppError";
import jwt from "jsonwebtoken"
import { config } from "../../config/env";
const signupUser = async (payload: SignupUserService) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 10);

  //*   validationError star
  const validationError: { field: string; message: string }[] = [];

  const checkRole = role === undefined ? "attendee" : typeof role === "string" ? role.trim()  : "";
  if (checkRole !== "attendee" && checkRole !== "organizer") {
    throw new AppError(400, "Validation failure", [{field : "role", message : "Role must be attendee or organizer"}])
  }

  if (typeof name !== "string" || !name.trim()) {
    validationError.push({ field: "name", message: "Name is required" });
  }

    if ( typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    validationError.push({
      field: "email",
      message: "A valid email is required",
    });
  }

  if (typeof password !== "string" || !password.trim()) {
    validationError.push({
      field: "password",
      message: "Password is required",
    });
  }

  if (validationError.length > 0) {
    throw new AppError(400, " validation failure.", validationError);
  }
  //*   validationError end


  try {
    const result = await authRepository.signupUser({
      name,
      email,
      passwordHash: hashPassword,
      role: checkRole ?? "attendee",
    });
    return result;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(409, "email already registered");
    }  throw error
  }

};

const loginUser = async (payload: { email: string; password: string }) => {
  const { email, password } = payload;


    const validationError: { field: string; message: string }[] = [];

    if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
    validationError.push({
        field: "email",
        message: "A valid email is required",
    });
    }

    if (typeof password !== "string" || !password.trim()) {
    validationError.push({
        field: "password",
        message: "Password is required",
    });
    }

    if (validationError.length > 0) {
    throw new AppError(400, " validation failure.", validationError);
    }


// TODO : repository
    const result = await authRepository.loginUser(email)
    const user = result.rows[0]

    if(!user){
        throw new AppError(401, "invalid email"); // TODO : EMAIL OR PASSS
    }
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      throw new AppError(401, "invalid password"); // TODO : EMAIL OR PASSS
    }

    const token = jwt.sign({ id: user.id, role: user.role,  },
      config.jwt_secret,
      { expiresIn: config.jwt_expires_in },
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };

};



export const authService = {
  signupUser,
  loginUser,
};