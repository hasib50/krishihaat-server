import { createRemoteJWKSet, jwtVerify } from "jose";
import mongoose from "mongoose";

let jwks;

export async function verifyToken(req, res, next) {
  try {
    jwks ??= createRemoteJWKSet(new URL(`${process.env.CLIENT_URL.replace(/\/$/, "")}/api/auth/jwks`));
    const token = req.headers.authorization?.split(" ")[1];
    const { payload } = await jwtVerify(token, jwks);
    req.user = { email: payload.email };
    next();
  } catch {
    res.status(401).json({ message: "Unauthorized" });
  }
}

// BetterAuth owns the "user" collection, so we read it directly.
const requireRole = (role) => async (req, res, next) => {
  const user = await mongoose.connection.collection("user").findOne({ email: req.user.email });
  if (user?.role !== role) return res.status(403).json({ message: "Forbidden" });
  req.account = user;
  next();
};

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyAdmin = requireRole("admin");
