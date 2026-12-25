import jwt from "jsonwebtoken";

const getSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return secret;
};

export const generateToken = (user) => {
  if (
    !Number.isSafeInteger(user.sessionVersion) ||
    user.sessionVersion < 0
  ) {
    throw new Error("Invalid account session version.");
  }

  return jwt.sign(
    {
      role: user.role,
      sv: user.sessionVersion,
    },
    getSecret(),
    {
      subject: user.id,
      expiresIn: "1h",
      algorithm: "HS256",
    },
  );
};

export const verifyToken = (token) => {
  return jwt.verify(token, getSecret(), {
    algorithms: ["HS256"],
  });
};

export function hasValidSessionVersion(
  payload,
  currentVersion,
) {
  if (
    !payload ||
    typeof payload !== "object" ||
    !Number.isSafeInteger(currentVersion) ||
    currentVersion < 0
  ) {
    return false;
  }

  // Legacy tokens remain valid only for version-zero accounts.
  const tokenVersion =
    payload.sv === undefined ? 0 : payload.sv;

  return (
    Number.isSafeInteger(tokenVersion) &&
    tokenVersion >= 0 &&
    tokenVersion === currentVersion
  );
}
