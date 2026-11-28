import crypto from "node:crypto";
import "server-only";

const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey() {
    const encodedKey = process.env.ID_NUMBER_ENCRYPTION_KEY?.trim();
    if (!encodedKey) {
        throw new Error(
            "ID_NUMBER_ENCRYPTION_KEY is missing. Set it to a 32-byte base64-encoded key.",
        );
    }

    let key;
    try {
        key = Buffer.from(encodedKey, "base64");
    } catch {
        throw new Error("ID_NUMBER_ENCRYPTION_KEY must be a valid base64-encoded key.");
    }

    if (key.length !== 32) {
        throw new Error(
            `ID_NUMBER_ENCRYPTION_KEY must decode to exactly 32 bytes; received ${key.length}.`,
        );
    }

    return key;
}

export function decryptField(payload) {
    if (typeof payload !== "string" || payload.length === 0) {
        throw new Error("Encrypted payload must be a non-empty string.");
    }

    const combined = Buffer.from(payload, "base64");
    const minimumLength = IV_LENGTH + AUTH_TAG_LENGTH + 1;
    if (combined.length < minimumLength) {
        throw new Error("Encrypted payload is invalid or truncated.");
    }

    const iv = combined.subarray(0, IV_LENGTH);
    const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const ciphertext = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        getEncryptionKey(),
        iv,
        { authTagLength: AUTH_TAG_LENGTH },
    );
    decipher.setAuthTag(authTag);

    return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
    ]).toString("utf8");
}
