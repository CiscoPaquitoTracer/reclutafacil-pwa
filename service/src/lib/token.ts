import { jwtVerify, SignJWT } from "jose";
import { config } from "../config.js";
import { ROLES, type Role } from "../db/schema.js";

export type TokenPayload = { userId: number; role: Role };

const secret = () => new TextEncoder().encode(config.JWT_SECRET);
const ISSUER = "reclutafacil-api";

export async function signToken(payload: TokenPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime(`${config.JWT_TTL_HOURS}h`)
    .sign(secret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], issuer: ISSUER });
    const { userId, role } = payload;
    if (typeof userId !== "number" || !ROLES.includes(role as Role)) return null;
    return { userId, role: role as Role };
  } catch {
    return null;
  }
}
