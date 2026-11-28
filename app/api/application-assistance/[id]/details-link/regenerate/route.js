import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";

async function requireAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;
    const result = verifySession(token);
    if (!result.valid || !["admin", "superadmin"].includes(result.payload?.role)) return null;
    return result.payload;
}

async function regenerateOnce(Applications, id) {
    const token = crypto.randomBytes(24).toString("base64url");
    return Applications.findOneAndUpdate(
        { _id: id, detailsStatus: { $ne: "submitted" } },
        {
            $set: {
                detailsToken: token,
                detailsLinkExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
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
            updated = await regenerateOnce(Applications, id);
        } catch (error) {
            if (error?.code !== 11000) throw error;
            updated = await regenerateOnce(Applications, id);
        }
        if (!updated) {
            return NextResponse.json({ error: "Submitted applications must be reopened" }, { status: 409 });
        }

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({ adminEmail: admin.email || "unknown", applicationId: id, action: "regenerate" });
        return NextResponse.json({
            detailsStatus: updated.detailsStatus,
            detailsLinkExpiresAt: updated.detailsLinkExpiresAt,
        });
    } catch (error) {
        console.error("Failed to regenerate details link:", error);
        return NextResponse.json({ error: "Failed to regenerate details link" }, { status: 500 });
    }
}
