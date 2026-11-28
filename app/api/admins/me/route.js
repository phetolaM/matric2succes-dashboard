import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDbConnection } from "@/lib/db/connection";
import { DATABASES } from "@/lib/db/databases";
import { getAdminCredentialModel } from "@/lib/models/adminCredential";
import { verifySession } from "@/lib/auth/session";

export async function GET() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("session")?.value;
        const session = token ? verifySession(token) : null;
        const adminId = session?.valid ? session.payload?.sub : null;

        if (!adminId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const conn = await getDbConnection(DATABASES.ADMIN);
        const AdminCredential = getAdminCredentialModel(conn);

        // Read from the database so a renamed admin shows the new name
        const admin = await AdminCredential.findById(adminId)
            .select("adminName email role")
            .lean();

        if (!admin) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        return NextResponse.json(admin, { status: 200 });
    } catch (err) {
        console.error("Fetch current admin error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}