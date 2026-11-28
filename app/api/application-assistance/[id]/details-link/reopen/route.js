import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { getApplicationDetailsModel } from "@/lib/models/applicationDetails";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";

async function requireAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;
    const result = verifySession(token);
    if (!result.valid || !["admin", "superadmin"].includes(result.payload?.role)) return null;
    return result.payload;
}

async function reopenOnce(Applications, id) {
    const token = crypto.randomBytes(24).toString("base64url");
    return Applications.findOneAndUpdate(
        { _id: id, detailsStatus: "submitted" },
        {
            $set: {
                detailsToken: token,
                detailsStatus: "in_progress",
                detailsLinkExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
            $unset: {
                detailsSubmittedAt: "",
                detailsLinkEmailedAt: "",
                detailsLinkEmailedTo: "",
                detailsLinkEmailStatus: "",
                detailsLinkEmailAttemptedAt: "",
            },
        },
        { new: true },
    ).lean();
}

export async function POST(request, { params }) {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    try {
        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Applications = getApplicationAssistanceModel(conn);
        let updated;
        try {
            updated = await reopenOnce(Applications, id);
        } catch (error) {
            if (error?.code !== 11000) throw error;
            updated = await reopenOnce(Applications, id);
        }

        if (!updated) {
            return NextResponse.json(
                { error: "Application is not submitted or was not found" },
                { status: 409 },
            );
        }

        const Details = getApplicationDetailsModel(conn);
        await Details.updateOne(
            { applicationId: id },
            { $unset: { submittedAt: "" } },
        );

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({ adminEmail: admin.email || "unknown", applicationId: id, action: "reopen" });
        return NextResponse.json({
            detailsStatus: updated.detailsStatus,
            detailsLinkExpiresAt: updated.detailsLinkExpiresAt,
        });
    } catch (error) {
        console.error("Failed to reopen details link:", error);
        return NextResponse.json({ error: "Failed to reopen details link" }, { status: 500 });
    }
}
