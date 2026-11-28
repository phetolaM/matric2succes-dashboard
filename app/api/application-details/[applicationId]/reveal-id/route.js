import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationDetailsModel } from "@/lib/models/applicationDetails";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";
import { decryptField } from "@/lib/security/idNumberEncryption";

async function requireAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;
    const result = verifySession(token);
    if (!result.valid || !["admin", "superadmin"].includes(result.payload?.role)) {
        return null;
    }
    return result.payload;
}

export async function POST(request, { params }) {
    const admin = await requireAdmin();
    if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId } = await params;
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    try {
        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Details = getApplicationDetailsModel(conn);
        const details = await Details.findOne({ applicationId })
            .select("+personal.idNumberEncrypted")
            .lean();
        const encryptedId = details?.personal?.idNumberEncrypted;
        if (!encryptedId) {
            return NextResponse.json({ error: "ID number not available" }, { status: 404 });
        }

        const idNumber = decryptField(encryptedId);
        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({
            adminEmail: admin.email || "unknown",
            applicationId,
            documentType: "id_number",
            action: "reveal_id",
        });

        return NextResponse.json({ idNumber }, { status: 200 });
    } catch (error) {
        console.error("Failed to reveal application ID number:", error);
        return NextResponse.json(
            { error: "Failed to reveal ID number" },
            { status: 500 },
        );
    }
}
