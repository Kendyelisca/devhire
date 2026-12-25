import "dotenv/config";

import {
  generateSecret,
  generateURI,
} from "otplib";

import QRCode from "qrcode";

import { prisma } from "../src/config/prisma.js";

import {
  encryptMfaSecret,
  validateMfaEncryptionKey,
} from "../src/utils/mfaCrypto.js";

async function provisionAdminMfa() {
  validateMfaEncryptionKey();

  const email = process.env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  if (!email) {
    throw new Error("ADMIN_EMAIL is required.");
  }

  const account = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
    },
  });

  if (!account) {
    throw new Error("Administrator account not found.");
  }

  const secret = generateSecret();

  const uri = generateURI({
    issuer: "DevHire",
    label: email,
    secret,
  });

  const qr = await QRCode.toString(uri, {
    type: "terminal",
    small: true,
  });

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM users
      WHERE id = ${account.id}::uuid
      FOR UPDATE
    `;

    const admin = await tx.user.findUnique({
      where: { id: account.id },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        adminMfa: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (
      !admin ||
      admin.email !== email ||
      admin.role !== "ADMIN" ||
      !admin.isActive
    ) {
      throw new Error(
        "Account is not an active administrator.",
      );
    }

    if (admin.adminMfa) {
      throw new Error(
        "MFA is already provisioned. No changes made.",
      );
    }

    await tx.adminMfa.create({
      data: {
        userId: admin.id,
        encryptedSecret: encryptMfaSecret(
          secret,
          admin.id,
        ),
      },
    });

    await tx.user.update({
      where: { id: admin.id },
      data: {
        sessionVersion: {
          increment: 1,
        },
      },
    });

    await tx.adminMfaChallenge.updateMany({
      where: {
        userId: admin.id,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    await tx.authSession.updateMany({
      where: {
        userId: admin.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  });

  console.log("[PASS] Administrator MFA provisioned.");

  console.log(
    "Scan this QR code using your authenticator app:",
  );

  console.log(qr);

  console.log("Manual setup key:", secret);

  console.log(
    "Sign in and enter your authenticator code to activate MFA.",
  );

  console.log(
    "Keep this setup information private.",
  );
}

try {
  await provisionAdminMfa();
} catch (error) {
  console.error(
    "MFA provisioning failed:",
    error.message,
  );

  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
