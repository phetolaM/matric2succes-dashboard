import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationDetailsModel } from "@/lib/models/applicationDetails";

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

export async function GET(request, { params }) {
    if (!(await requireAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { applicationId } = await params;
    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
    }

    try {
        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Details = getApplicationDetailsModel(conn);
        const details = await Details.findOne({ applicationId }).lean();

        return NextResponse.json({
            applicationId,
            personal: {
                firstName: details?.personal?.firstName || "",
                lastName: details?.personal?.lastName || "",
                idNumberLast4: details?.personal?.idNumberLast4 || "",
                dateOfBirth: details?.personal?.dateOfBirth || null,
                phoneNumber: details?.personal?.phoneNumber || "",
                email: details?.personal?.email || "",
            },
            guardian: details?.guardian || {},
            address: details?.address || {},
            currentStatus: details?.currentStatus || "",
            school: details?.school || {},
            higherEducation: details?.higherEducation || {},
            courseChoices: Array.isArray(details?.courseChoices)
                ? details.courseChoices
                : [],
            consent: details?.consent || {},
            lastSavedAt: details?.lastSavedAt || null,
            documents: (details?.documents || []).map((document) => ({
                type: document.type || "",
                originalName: document.originalName || "Document",
                mimeType: document.mimeType || "",
                sizeBytes: document.sizeBytes || 0,
                uploadedAt: document.uploadedAt || null,
                storagePath: document.storagePath,
            })),
            submittedAt: details?.submittedAt || null,
        });
    } catch (error) {
        console.error("Failed to fetch application details:", error);
        return NextResponse.json(
            { error: "Failed to fetch application details" },
            { status: 500 },
        );
    }
}
