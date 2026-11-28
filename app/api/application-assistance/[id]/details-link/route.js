import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { verifySession } from "@/lib/auth/session";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";

export const runtime = "nodejs";

async function isAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;

    const { valid, payload } = verifySession(token);
    if (!valid || !["admin", "superadmin"].includes(payload?.role)) return null;
    return payload;
}

export async function PATCH(request, { params }) {
    try {
        const admin = await isAdmin();
        if (!admin) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        if (!id) {
            return NextResponse.json({ error: "Missing record ID" }, { status: 400 });
        }

        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Applications = getApplicationAssistanceModel(conn);
        const updated = await Applications.findByIdAndUpdate(
            id,
            { $set: { detailsLinkExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } },
            { new: true },
        ).lean();

        if (!updated) {
            return NextResponse.json({ error: "Record not found" }, { status: 404 });
        }

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({
            adminEmail: admin.email || "unknown",
            applicationId: id,
            action: "extend",
        });

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error("Failed to extend application details link:", error);
        return NextResponse.json(
            { error: "Failed to extend application details link" },
            { status: 500 },
        );
    }
}
