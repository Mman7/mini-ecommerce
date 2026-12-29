import type { Request, Response } from "express";
import * as authService from "./auth.service.ts";
import {
  accessTokenExpiresIn,
  refreshTokenExpiresIn,
} from "../../utils/jwt.ts";
// info after build auth, add simple validation using zod

interface RegisterBody {
  name: string;
  email: string;
  password: string;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/", // Critical: Ensures cookies are accessible across all routes
};

export const handleLogin = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email and password are required" });

  try {
    const { accessToken, refreshToken, user } = await authService.loginAccount(
      email,
      password,
    );
    return res
      .cookie("accessToken", accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: accessTokenExpiresIn, // 15 mins
      })
      .cookie("refreshToken", refreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: refreshTokenExpiresIn, // 7 days
      })
      .status(200)
      .json({ message: "Login successful!", user });
  } catch (error: Error | any) {
    if (error.message === "Invalid email or password") {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    console.log(error);
    // Fallback for other errors (e.g., missing credentials, database errors)
    return res.status(400).json({ message: "Bad request" });
  }
};

export const handleLogout = async (req: Request, res: Response) => {
  const { refreshToken } = req.cookies ?? {};

  if (!refreshToken) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    // 1. removed refresh token from database
    await authService.logoutAccount(refreshToken);

    // 2 . clear cookies
    return res
      .clearCookie("accessToken", COOKIE_OPTIONS)
      .clearCookie("refreshToken", COOKIE_OPTIONS)
      .clearCookie("user", COOKIE_OPTIONS)
      .status(200)
      .json({ message: "Logout successful!" });
  } catch (error: any) {
    return res.status(500).json({ message: "Unable to log out" });
  }
};

/**
 *  @param req - Express Request object containing the registration details in the body
 *  @param res - Express Response object used to send back the appropriate HTTP response
 */
export const handleRegister = async (req: Request, res: Response) => {
  // all comments should be in english
  const { name, email, password } = req.body as RegisterBody;

  // 1. Basic frontend parameter validation (as the first line of defense, to avoid unnecessary database queries)
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ message: "Name, email and password are required" });
  }

  try {
    // 2. Call the Service layer to create a user and generate tokens
    const { accessToken, refreshToken } = await authService.registerAccount(
      name,
      password,
      email,
    );

    // 3. Security best practice: write tokens to cookies, do not expose refreshToken in JSON response
    return res
      .cookie("accessToken", accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: accessTokenExpiresIn, // 15 mins
      })
      .cookie("refreshToken", refreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: refreshTokenExpiresIn, // 7 days
      })
      .status(201) // 201 Created status code is very appropriate for user creation
      .json({
        message: "Register successful!",
      });
  } catch (error: any) {
    // 4. Map error status codes accurately
    console.error(error); // Log the error for debugging purposes
    if (
      error.message.includes("Email is already in use") ||
      error.message.includes("registered") ||
      error.message.includes("already in use")
    ) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    // Other unknown errors (e.g., database down, invalid format, etc.)
    return res.status(400).json({ message: "Unable to register account" });
  }
};

export const handleRefreshToken = async (req: Request, res: Response) => {
  // decode the refresh token from the cookie
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) return res.status(401).json({ message: "Unauthorized" });

  try {
    const { accessToken, refreshToken: newRefreshToken } =
      await authService.refreshAccessToken(refreshToken);

    return res
      .status(200)
      .cookie("accessToken", accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: accessTokenExpiresIn, // 15 mins
      })
      .cookie("refreshToken", newRefreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: refreshTokenExpiresIn, // 7 days
      })
      .json({ message: "Token refreshed successfully!" });
  } catch (error: any) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
};

export const handleForgotPassword = async (req: Request, res: Response) => {
  try {
    await authService.requestPasswordReset(req.body.email.trim());
  } catch (error) {
    // Keep the response identical for existing and unknown addresses.
    console.error("Password reset email could not be sent", error);
  }
  return res.status(200).json({
    message: "If an account exists for that email, a reset link has been sent.",
  });
};

export const handleResetPassword = async (req: Request, res: Response) => {
  try {
    await authService.resetPassword(req.body.token, req.body.password);
    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid or expired reset link") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Password reset failed", error);
    return res.status(500).json({ message: "Unable to reset password" });
  }
};
