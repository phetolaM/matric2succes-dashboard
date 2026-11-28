import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { deleteStudentDetails } from "@/lib/services/studentDeletion";
import {
    DRAFT_RETENTION_DAYS_AFTER_EXPIRY,
    COMPLETED_RETENTION_MONTHS,
    MAX_RETENTION_MONTHS,
    RETENTION_CRON_BATCH_SIZE,
} from "@/lib/retention/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function constantTimeEquals(received, expected) {
    const receivedBuffer = Buffer.from(received || "", "utf8");
    const expectedBuffer = Buffer.from(expected || "", "utf8");
    if (receivedBuffer.length !== expectedBuffer.length) return false;
    return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

function monthsAgo(months) {
    const date = new Date();
    date.setMonth(date.getMonth() - months);
    return date;
}

function classify(application, now, draftCutoff, completedCutoff, maxCutoff) {
    if (application.detailsDataDeletedAt) return null;

    if (
        application.detailsStatus !== "submitted" &&
        application.detailsLinkExpiresAt &&
        new Date(application.detailsLinkExpiresAt) <= draftCutoff
    ) {
        return "draft";
    }

    if (application.detailsStatus === "submitted") {
        if (application.detailsSubmittedAt && new Date(application.detailsSubmittedAt) <= maxCutoff) {
            return "max";
        }

        const universityApplications = Array.isArray(application.universityApplications)
            ? application.universityApplications
            : [];
        const allDone =
            universityApplications.length > 0 &&
            universityApplications.every((item) => item.progressStatus === "Done");
        if (
            allDone &&
            application.updatedAt &&
            new Date(application.updatedAt) <= completedCutoff
        ) {
            return "completed";
        }
    }
    return null;
}

export async function GET(request) {
    const secret = process.env.CRON_SECRET;
    if (!secret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const authorization = request.headers.get("authorization") || "";
    const expected = `Bearer ${secret}`;
    if (!constantTimeEquals(authorization, expected)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const now = new Date();
        const draftCutoff = new Date(
            now.getTime() - DRAFT_RETENTION_DAYS_AFTER_EXPIRY * 24 * 60 * 60 * 1000,
        );
        const completedCutoff = monthsAgo(COMPLETED_RETENTION_MONTHS);
        const maxCutoff = monthsAgo(MAX_RETENTION_MONTHS);
        const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
        const Applications = getApplicationAssistanceModel(conn);

        const applications = await Applications.find({
            detailsDataDeletedAt: { $exists: false },
        }).lean();

        const candidates = applications
            .map((application) => ({
                application,
                rule: classify(application, now, draftCutoff, completedCutoff, maxCutoff),
            }))
            .filter((item) => item.rule);

        const counts = {
            draft: candidates.filter((item) => item.rule === "draft").length,
            completed: candidates.filter((item) => item.rule === "completed").length,
            max: candidates.filter((item) => item.rule === "max").length,
        };
        const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";

        if (dryRun) {
            return NextResponse.json({
                dryRun: true,
                candidates: candidates.length,
                counts,
                processed: 0,
                deleted: 0,
                failed: 0,
            });
        }

        let deleted = 0;
        let failed = 0;
        for (const candidate of candidates.slice(0, RETENTION_CRON_BATCH_SIZE)) {
            try {
                await deleteStudentDetails(candidate.application._id, {
                    reason: `retention_${candidate.rule}`,
                });
                deleted += 1;
            } catch (error) {
                failed += 1;
                console.error("Retention deletion failed", {
                    applicationId: String(candidate.application._id),
                    errorType: error?.name || error?.constructor?.name || "UnknownError",
                });
            }
        }

        return NextResponse.json({
            dryRun: false,
            candidates: candidates.length,
            counts,
            processed: Math.min(candidates.length, RETENTION_CRON_BATCH_SIZE),
            deleted,
            failed,
        });
    } catch (error) {
        console.error("Retention route failed", {
            errorType: error?.name || error?.constructor?.name || "UnknownError",
        });
        return NextResponse.json({ error: "Retention processing failed" }, { status: 500 });
    }
}
