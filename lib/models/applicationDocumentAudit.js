import mongoose from "mongoose";

const applicationDocumentAuditSchema = new mongoose.Schema(
    {
        adminEmail: { type: String },
        applicationId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            index: true,
        },
        documentType: { type: String },
        storagePath: { type: String },
        action: {
            type: String,
            enum: [
                "view",
                "download",
                "reveal_id",
                "extend",
                "reopen",
                "regenerate",
                "resend_email",
                "whatsapp",
                "delete_student_data",
                "retention_delete",
            ],
            required: true,
        },
        reason: { type: String },
        filesDeleted: { type: Number, default: 0 },
    },
    { timestamps: true, collection: "applicationDocumentAudit" },
);

applicationDocumentAuditSchema.index(
    { createdAt: 1 },
    { expireAfterSeconds: 63072000 },
);

export function getApplicationDocumentAuditModel(connection) {
    if (!connection) {
        throw new Error("getApplicationDocumentAuditModel requires a connection");
    }

    return (
        connection.models.ApplicationDocumentAudit ||
        connection.model(
            "ApplicationDocumentAudit",
            applicationDocumentAuditSchema,
            "applicationDocumentAudit",
        )
    );
}
