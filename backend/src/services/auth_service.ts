import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  getUserByEmail,
  createUser,
  checkUserExist,
  checkExistingPassword,
  updatePassword,
} from "@/models/users_model.js";
import {
  deleteRefreshToken,
  findRefreshToken,
  saveRefreshToken,
} from "@/models/refresh_token_model.js";
import { LoginInput } from "@/Types/auth.js";
import { AppError } from "@/utils/app_error.js";
import {
  deleteToken,
  getTokenInfo,
  insertToken,
} from "@/models/password_reset_model.js";
import { emailjs } from "@/utils/transporter.js";

export const loginService = async ({ email, password }: LoginInput) => {
  const user = await getUserByEmail(email);

  if (!user || user?.deleted_at !== null) {
    throw new AppError("USER NOT FOUND", 404);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("INVALID CREDENTIALS", 401);
  }

  const accesstoken = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: "15m" },
  );

  const refreshtoken = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: "7d" },
  );

  await saveRefreshToken(user.id, refreshtoken);

  return {
    refreshtoken,
    accesstoken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const registerService = async (
  email: string,
  password: string,
  name: string,
) => {
  const existingUser = await getUserByEmail(email);

  if (existingUser) {
    if (existingUser.deleted_at !== null) {
      throw new AppError(
        "Account is deactivated. Please contact support.",
        403,
      );
    }
    throw new AppError("account already register on this mail", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await createUser(name, email, hashedPassword);

  return {
    data: user,
  };
};

export const forgotPasswordService = async (email: string) => {
  const user = await checkUserExist(email);

  if (!user || user?.deleted_at !== null) {
    throw new AppError("Not Found", 404);
  }

  const userId = user.id;

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  const storeToken = await insertToken(userId, token, expiresAt);

  if (storeToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await emailjs.send(
      process.env.EMAILJS_SERVICE_ID!,
      process.env.EMAILJS_TEMPLATE_ID!,
      {
        to_email: email,
        reset_url: resetUrl,
      },
    );
  }
};

export const resetPasswordService = async (
  token: string,
  newPassword: string,
) => {
  const tokenInfo = await getTokenInfo(token);

  if (!tokenInfo) {
    throw new AppError("Invalid Token", 400);
  }

  const { user_id, expires_at } = tokenInfo;

  if (new Date() > new Date(expires_at)) {
    await deleteToken(token);
    throw new AppError(
      "Token has expired. Please request a new reset link.",
      400,
    );
  }

  const existingPassword = await checkExistingPassword(user_id);
  const isPasswordValid = await bcrypt.compare(newPassword, existingPassword);

  if (isPasswordValid) {
    throw new AppError("New and Current Password cannot be the same", 400);
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  const user = await updatePassword(user_id, hashedPassword);

  await deleteToken(token);

  return user;
};

export const logoutService = async (userId: number) => {
  await deleteRefreshToken(userId);
};

export const refreshService = async (refreshToken: string) => {
  let decodedToken: string | jwt.JwtPayload;

  try {
    decodedToken = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!);
  } catch {
    throw new AppError("Invalid or Expired Token", 401);
  }

  if (typeof decodedToken === "string") {
    throw new AppError("Unauthorized", 401);
  }

  const { id, role } = decodedToken as {
    id: number;
    role: "user" | "admin";
  };

  const storedToken = await findRefreshToken(refreshToken);

  if (!storedToken) {
    throw new AppError("Invalid session. Please log in again.", 401);
  }

  return jwt.sign({ id, role }, process.env.JWT_SECRET!, {
    expiresIn: "15m",
  });
};
