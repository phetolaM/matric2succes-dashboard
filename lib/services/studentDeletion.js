import "server-only";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getApplicationDetailsModel } from "@/lib/models/applicationDetails";
import { getApplicationAssistanceModel } from "@/lib/models/applicationAssistance";
import { getApplicationDocumentAuditModel } from "@/lib/models/applicationDocumentAudit";
import { getSupabaseServerClient } from "@/lib/services/supabase";

const BUCKET = process.env.SUPABASE_APPLICATION_DETAILS_BUCKET || "application-details";

async function listAllObjects(storage, prefix) {
    const found = [];
    const visit = async (currentPrefix) => {
        let offset = 0;
        while (true) {
            const { data, error } = await storage
                .from(BUCKET)
                .list(currentPrefix, { limit: 1000, offset });
            if (error) throw error;
            if (!data || data.length === 0) break;

            for (const entry of data) {
                if (entry.id == null || entry.metadata == null) {
                    await visit(`${currentPrefix.replace(/\/$/, "")}/${entry.name}`.replace(/^\/+/, ""));
                } else {
                    found.push(`${currentPrefix.replace(/\/$/, "")}/${entry.name}`.replace(/^\/+/, ""));
                }
            }
            if (data.length < 1000) break;
            offset += 1000;
        }
    };
    await visit(prefix);
    return found;
}

export async function deleteStudentDetails(applicationId, { reason }) {
    if (!applicationId) throw new Error("applicationId is required");
    if (!reason) throw new Error("reason is required");

    const conn = await getDbConnection(DATABASES.APPLICATION_ASSISTANCE);
    const Details = getApplicationDetailsModel(conn);
    const details = await Details.findOne({ applicationId }).lean();

    const storagePaths = new Set(
        (details?.documents || [])
            .map((document) => String(document?.storagePath || "").trim())
            .filter(Boolean),
    );

    const supabase = getSupabaseServerClient();
    const prefixObjects = await listAllObjects(supabase.storage, String(applicationId));
    prefixObjects.forEach((path) => storagePaths.add(path));

    const paths = [...storagePaths];
    for (let index = 0; index < paths.length; index += 100) {
        const { error } = await supabase.storage
            .from(BUCKET)
            .remove(paths.slice(index, index + 100));
        if (error) throw error;
    }

    const deletedDetails = await Details.deleteOne({ applicationId });

    const Applications = getApplicationAssistanceModel(conn);
    await Applications.updateOne(
        { _id: applicationId },
        {
            $set: {
                detailsDataDeletedAt: new Date(),
                detailsDataDeletedReason: reason,
            },
            $unset: { detailsToken: "", detailsLinkExpiresAt: "" },
        },
    );

    const Audit = getApplicationDocumentAuditModel(conn);
    await Audit.create({
        applicationId,
        action: reason === "admin_request" ? "delete_student_data" : "retention_delete",
        reason,
        filesDeleted: paths.length,
    });

    return {
        ok: true,
        filesDeleted: paths.length,
        detailsDeleted: deletedDetails.deletedCount > 0,
    };
}
