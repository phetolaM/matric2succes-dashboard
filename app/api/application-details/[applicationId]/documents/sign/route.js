import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { verifySession } from "@/lib/auth/session";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationDetailsModel } from "@/lib/models/applicationDetails";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";
import { getSupabaseServerClient } from "@/lib/services/supabase";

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
        const body = await request.json();
        const storagePath = String(body?.storagePath || "").trim();
        const mode = body?.mode === "download" ? "download" : "view";
        if (!storagePath) {
            return NextResponse.json({ error: "storagePath is required" }, { status: 400 });
        }

        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Details = getApplicationDetailsModel(conn);
        const details = await Details.findOne({ applicationId }).lean();
        const document = (details?.documents || []).find(
            (item) => item.storagePath === storagePath,
        );

        if (!document) {
            return NextResponse.json({ error: "Document not found" }, { status: 404 });
        }

        const supabase = getSupabaseServerClient();
        const bucket = process.env.SUPABASE_APPLICATION_DETAILS_BUCKET || "application-details";
        const options = mode === "download"
            ? { download: document.originalName || "document" }
            : undefined;
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(document.storagePath, 60, options);

        if (error || !data?.signedUrl) {
            console.error("Failed to sign application document:", error);
            return NextResponse.json(
                { error: "Failed to sign document" },
                { status: 500 },
            );
        }

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({
            adminEmail: admin.email || "unknown",
            applicationId,
            documentType: document.type || "",
            storagePath: document.storagePath,
            action: mode,
        });

        return NextResponse.json({ signedUrl: data.signedUrl }, { status: 200 });
    } catch (error) {
        console.error("Failed to create application document signed URL:", error);
        return NextResponse.json(
            { error: "Failed to create signed URL" },
            { status: 500 },
        );
    }
}
