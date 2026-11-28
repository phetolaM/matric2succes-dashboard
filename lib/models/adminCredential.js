import mongoose from "mongoose";

const adminCredentialSchema = new mongoose.Schema(
    {
        adminName: { type: String, trim: true, required: true },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        role: { type: String, default: "admin" },
    },
    { timestamps: true },
);

export function getAdminCredentialModel(connection) {
   if (!connection)
        throw new Error("getAdminCredentialModel requires a connection");

    const existing = connection.models.adminCredential;
    // Reuse the cached model only if it already knows adminName
    if (existing && existing.schema.path("adminName")) return existing;
    if (existing) connection.deleteModel("adminCredential");

    return connection.model(
        "adminCredential",
        adminCredentialSchema,
        "adminCredential",
    );
}
