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

const escapeHtml = (value) =>
    String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

function formatExpiryDate(date) {
    const value = date ? new Date(date) : null;
    if (!value || Number.isNaN(value.getTime())) return "";
    return new Intl.DateTimeFormat("en-ZA", {
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(value);
}

function buildEmail(fullName, universities, detailsUrl, expiryDate) {
    const firstName = String(fullName || "").trim().split(/\s+/)[0] || "there";
    const universityItems = universities
        .map((name) => `<li>${escapeHtml(name)}</li>`)
        .join("");
    const whatsappNumber = String(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "27693013603").trim();
    const whatsappUrl = `https://wa.me/${whatsappNumber}`;
    const html = `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f4f7f5;font-family:Arial,sans-serif;color:#333;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border-radius:12px;padding:32px;">
        <tr><td>
          <h1 style="color:#00563b;font-size:24px;margin:0 0 16px;">Complete your application details</h1>
          <p>Hi ${escapeHtml(firstName)},</p>
          <p>Please use this personal link to add your details and documents so we can apply on your behalf to:</p>
          <ul>${universityItems}</ul>
          <p style="text-align:center;margin:28px 0;">
            <a href="${escapeHtml(detailsUrl)}" style="display:inline-block;background:#00563b;color:#fff;text-decoration:none;padding:14px 22px;border-radius:8px;font-weight:bold;">Complete my details</a>
          </p>
          <p style="font-size:13px;overflow-wrap:anywhere;"><a href="${escapeHtml(detailsUrl)}">${escapeHtml(detailsUrl)}</a></p>
          <h2 style="color:#00563b;font-size:18px;">What to have ready</h2>
          <ul>
            <li>ID document: clear photo or scan of the front and back</li>
            <li>Grade 11 final results if you are currently in Grade 12</li>
            <li>Grade 12 statement/certificate if you have matriculated</li>
            <li>Latest transcript if you are studying</li>
            <li>Guardian details if you are under 18</li>
            <li>At least 4 course choices per university</li>
          </ul>
          <p>This link is personal. Do not share it. It expires on ${escapeHtml(expiryDate)}.</p>
          <p>You can save progress and return to the link. Once you submit, the link cannot be opened again.</p>
          <p>Need help? <a href="${escapeHtml(whatsappUrl)}" style="color:#00563b;">Contact us on WhatsApp</a>.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
    const text = [
        `Hi ${firstName},`,
        "",
        "Please use this personal link to add your details and documents so we can apply on your behalf to:",
        ...universities.map((name) => `- ${name}`),
        "",
        `Complete my details: ${detailsUrl}`,
        "",
        "What to have ready:",
        "- ID document: clear photo or scan of the front and back",
        "- Grade 11 final results if you are currently in Grade 12",
        "- Grade 12 statement/certificate if you have matriculated",
        "- Latest transcript if you are studying",
        "- Guardian details if you are under 18",
        "- At least 4 course choices per university",
        "",
        `This link is personal. Do not share it. It expires on ${expiryDate}.`,
        "You can save progress and return to the link. Once you submit, the link cannot be opened again.",
        `Need help on WhatsApp: ${whatsappUrl}`,
    ].join("\n");
    return { html, text };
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
        const recipient = String(body?.email || "").trim();
        const updateApplicationEmail = body?.updateApplicationEmail === true;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
            return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
        }
        if (!process.env.RESEND_API_KEY) {
            return NextResponse.json({ error: "RESEND_API_KEY is not configured" }, { status: 500 });
        }

        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Applications = getApplicationAssistanceModel(conn);
        const application = await Applications.findById(id).lean();
        if (!application) return NextResponse.json({ error: "Application not found" }, { status: 404 });
        if (!application.detailsToken || !application.detailsLinkExpiresAt) {
            return NextResponse.json({ error: "Details link is missing" }, { status: 409 });
        }

        const attemptedAt = new Date();
        await Applications.updateOne(
            { _id: id },
            {
                $set: {
                    detailsLinkEmailStatus: "pending",
                    detailsLinkEmailAttemptedAt: attemptedAt,
                    detailsLinkEmailedTo: recipient,
                    ...(updateApplicationEmail ? { email: recipient } : {}),
                },
            },
        );

        const Audit = getApplicationDocumentAuditModel(conn);
        await Audit.create({
            adminEmail: admin.email || "unknown",
            applicationId: id,
            action: "resend_email",
        });

        const siteUrl = (
            process.env.NEXT_PUBLIC_SITE_URL ||
            process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ||
            ""
        ).replace(/\/$/, "");
        if (!siteUrl) {
            await Applications.updateOne({ _id: id }, { $set: { detailsLinkEmailStatus: "failed" } });
            throw new Error("Public site URL is not configured");
        }
        const detailsUrl = `${siteUrl}/application-assistance/user-details/${application.detailsToken}`;
        const expiryDate = formatExpiryDate(application.detailsLinkExpiresAt);
        const universities = Array.isArray(application.universities) ? application.universities : [];
        const email = buildEmail(application.fullName, universities, detailsUrl, expiryDate);
        const sender = process.env.RESEND_FROM_EMAIL || process.env.MAIL_FROM || "MyMatric2Success <noreply@mymatric2success.co.za>";

        const resendResponse = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
                "Idempotency-Key": `application-details-link:${id}:${attemptedAt.toISOString()}`,
            },
            body: JSON.stringify({
                from: sender,
                to: [recipient],
                subject: "Your MyMatric2Success application details form",
                html: email.html,
                text: email.text,
            }),
        });

        if (!resendResponse.ok) {
            await Applications.updateOne(
                { _id: id },
                { $set: { detailsLinkEmailStatus: "failed", detailsLinkEmailAttemptedAt: attemptedAt } },
            );
            throw new Error("Resend rejected the email");
        }

        await Applications.updateOne(
            { _id: id },
            {
                $set: {
                    detailsLinkEmailStatus: "sent",
                    detailsLinkEmailedAt: new Date(),
                    detailsLinkEmailedTo: recipient,
                    detailsLinkEmailAttemptedAt: attemptedAt,
                },
            },
        );

        return NextResponse.json({ ok: true }, { status: 200 });
    } catch (error) {
        console.error("Failed to resend details link email:", {
            applicationId: String(id),
            errorType: error?.name || error?.constructor?.name || "UnknownError",
        });
        return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    }
}
