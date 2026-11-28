import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { deleteStudentDetails } from "@/lib/services/studentDeletion";

async function requireAdmin() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;
    const result = verifySession(token);
    if (!result.valid || !["admin", "superadmin"].includes(result.payload?.role)) return null;
    return result.payload;
}

export async function POST(request, { params }) {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    try {
        const body = await request.json();
        const confirmation = String(body?.confirmation || "").trim();
        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Applications = getApplicationAssistanceModel(conn);
        const application = await Applications.findById(id).select("paymentReference").lean();
        if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });

        const validReference = String(application.paymentReference || "").trim();
        if (confirmation !== "DELETE" && (!validReference || confirmation !== validReference)) {
            return NextResponse.json({ error: "Confirmation does not match" }, { status: 400 });
        }

        const result = await deleteStudentDetails(id, { reason: "admin_request" });
        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error("Manual student data deletion failed", {
            applicationId: String(id),
            errorType: error?.name || error?.constructor?.name || "UnknownError",
        });
        return NextResponse.json(
            { error: "Student data deletion failed" },
            { status: 500 },
        );
    }
}
