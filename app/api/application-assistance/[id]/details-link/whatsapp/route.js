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

function normaliseSouthAfricanNumber(raw) {
    let digits = String(raw || "").replace(/[^\d+]/g, "");
    if (digits.startsWith("+27")) digits = digits.slice(1);
    if (/^27\d{9}$/.test(digits)) return digits;
    if (/^0\d{9}$/.test(digits)) return `27${digits.slice(1)}`;
    return null;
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
        const application = await Applications.findById(id).lean();
        if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });
        if (!application.detailsToken || !application.detailsLinkExpiresAt) {
            return NextResponse.json({ error: "Details link is missing" }, { status: 409 });
        }

        const phone = normaliseSouthAfricanNumber(application.phoneNumber);
        if (!phone) return NextResponse.json({ error: "Invalid South African phone number" }, { status: 400 });
        const siteUrl = (
            process.env.NEXT_PUBLIC_SITE_URL ||
            process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ||
            ""
        ).replace(/\/$/, "");
        if (!siteUrl) return NextResponse.json({ error: "Public site URL is not configured" }, { status: 500 });

        const expiry = new Intl.DateTimeFormat("en-ZA", {
            year: "numeric",
            month: "long",
            day: "numeric",
        }).format(new Date(application.detailsLinkExpiresAt));
        const detailsUrl = `${siteUrl}/application-assistance/user-details/${application.detailsToken}`;
        const message = `Hi ${String(application.fullName || "").trim().split(/\s+/)[0] || "there"}, please complete your MyMatric2Success application details using this personal link: ${detailsUrl}\n\nIt expires on ${expiry} and must not be shared.`;
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({
            adminEmail: admin.email || "unknown",
            applicationId: id,
            action: "whatsapp",
        });
        return NextResponse.json({ url }, { status: 200 });
    } catch (error) {
        console.error("Failed to build WhatsApp details link:", {
            applicationId: String(id),
            errorType: error?.name || error?.constructor?.name || "UnknownError",
        });
        return NextResponse.json({ error: "Failed to build WhatsApp link" }, { status: 500 });
    }
}
