"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import styles from "./application-assistance.module.css";
import {
    FiArrowLeft,
    FiRefreshCw,
    FiSearch,
    FiSave,
    FiUser,
    FiCheckCircle,
    FiX,
    FiEdit3,
    FiAlertCircle,
    FiClock,
    FiList,
    FiCalendar,
    FiHash,
    FiLock,
    FiAward,
    FiMail,
    FiCopy,
    FiEye,
    FiDownload,
    FiAlertTriangle,
    FiDollarSign,
    FiFileText,
} from "react-icons/fi";

/* ─────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────── */

const PROGRESS_OPTIONS        = ["Not Started", "Pending", "Done"];
const APPLICATION_STATUS_OPTIONS = ["Not Applied", "Applied", "Accepted", "Rejected"];
const STUDENT_PROGRESS_OPTIONS = ["Not Started", "In Progress", "Done"];
const DETAILS_FILTER_OPTIONS = ["All", "Not started", "In progress", "Submitted", "Expired", "Deleted"];

/* ─────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────── */

function normalizeStudentProgress(value) {
    const n = String(value || "").trim().toLowerCase();
    if (n === "done") return "Done";
    if (n === "in progress" || n === "inprogress" || n === "pending") return "In Progress";
    return "Not Started";
}

function toDateInputValue(dateValue) {
    if (!dateValue) return "";
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
}

function formatCurrency(amount, currency = "R") {
    const n = Number(amount) || 0;
    return `${currency}${n.toLocaleString("en-ZA")}`;
}

function getDetailsLink(token) {
    const baseUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL;
    if (!baseUrl || !token) return "";
    return `${baseUrl.replace(/\/$/, "")}/details/${encodeURIComponent(token)}`;
}

function getDetailsLinkState(client) {
    if (client.detailsDataDeletedAt) return "Deleted";
    if (client.detailsStatus === "submitted") return "Submitted";
    if (client.detailsLinkExpiresAt && new Date(client.detailsLinkExpiresAt) < new Date()) {
        return "Expired";
    }
    if (client.detailsStatus === "in_progress") return "In progress";
    return "Not started";
}

function formatDocumentSize(sizeBytes) {
    const size = Number(sizeBytes) || 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDocumentType(type) {
    const labels = {
        id_document: "ID Document",
        grade11_results: "Grade 11 Results",
        grade12_results: "Grade 12 Results",
        higher_ed_transcript: "Higher Education Transcript",
    };
    return labels[type] || type || "Document";
}

function formatDateValue(value) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function isStudentUnder18(dateOfBirth) {
    if (!dateOfBirth) return false;
    const birth = new Date(dateOfBirth);
    if (Number.isNaNaN(birth.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday =
        today.getMonth() < birth.getMonth() ||
        (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if (beforeBirthday) age -= 1;
    return age < 18;
}

function getEmailStatus(client) {
    if (client.detailsLinkEmailStatus === "sent") {
        const date = client.detailsLinkEmailedAt
            ? new Date(client.detailsLinkEmailedAt).toLocaleString()
            : "";
        return `Sent to ${client.detailsLinkEmailedTo || client.email || "student"}${date ? ` on ${date}` : ""}`;
    }
    if (client.detailsLinkEmailStatus === "failed") return "Failed - resend";
    return "Not sent yet";
}

/* ─────────────────────────────────────────────────
   MICRO COMPONENTS
───────────────────────────────────────────────── */

function ProgressBadge({ value }) {
    const normalized = normalizeStudentProgress(value);
    const classMap = {
        "Done":        styles.badgeDone,
        "In Progress": styles.badgeInProgress,
        "Not Started": styles.badgeNotStarted,
    };
    return (
        <span className={`${styles.badge} ${classMap[normalized] || styles.badgeNotStarted}`}>
            {normalized}
        </span>
    );
}

function AppStatusPill({ status }) {
    const map = {
        "Applied":     styles.pillPending,
        "Accepted":    styles.pillDone,
        "Rejected":    styles.pillRejected,
        "Not Applied": styles.pillNotApplied,
    };
    return (
        <span className={`${styles.pill} ${map[status] || styles.pillDefault}`}>
            {status || "Not Applied"}
        </span>
    );
}

function UniStatusPill({ status }) {
    const cls =
        status === "Done" ? styles.pillDone :
        status === "Pending" ? styles.pillPending :
        styles.pillDefault;
    return <span className={`${styles.pill} ${cls}`}>{status || "Not Started"}</span>;
}

function SkeletonCard() {
    return (
        <div className={styles.skeletonCard}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                <div className={styles.skeletonCircle} />
                <div style={{ flex: 1 }}>
                    <div className={styles.skeletonLine} style={{ width: "40%", height: "16px" }} />
                    <div className={styles.skeletonLine} style={{ width: "25%", height: "12px", marginTop: "8px" }} />
                </div>
                <div className={styles.skeletonLine} style={{ width: "80px", height: "32px", borderRadius: "8px" }} />
            </div>
        </div>
    );
}

function DetailField({ label, value, copyKey, copyFieldValue, copyFieldKey, missing = false, allowCopy = true, sensitive = false }) {
    const displayValue = value === null || value === undefined || value === "" ? "Not provided" : String(value);
    return (
        <div className={`${styles.detailField} ${missing ? styles.detailFieldMissing : ""} ${sensitive ? styles.sensitiveDetailField : ""}`}>
            <span className={styles.detailFieldLabel}>{label}</span>
            <div className={styles.detailFieldValueRow}>
                <span className={styles.detailFieldValue}>{displayValue}</span>
                {allowCopy && value !== null && value !== undefined && value !== "" && (
                    <button
                        type="button"
                        className={styles.fieldCopyBtn}
                        onClick={() => copyFieldValue(copyKey, value)}
                    >
                        <FiCopy />
                        {copyFieldKey === copyKey ? "Copied" : "Copy"}
                    </button>
                )}
            </div>
        </div>
    );
}

/* ─────────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────────── */

export default function ApplicationAssistancePage() {
    const router = useRouter();

    const [clients,              setClients]              = useState([]);
    const [loading,              setLoading]              = useState(true);
    const [error,                setError]                = useState("");
    const [searchTerm,           setSearchTerm]           = useState("");
    const [studentProgressFilter,setStudentProgressFilter]= useState("Not Started");
    const [isRefreshing,         setIsRefreshing]         = useState(false);
    const [isSavingById,         setIsSavingById]         = useState({});
    const [saveSuccess,          setSaveSuccess]          = useState(false);
    const [isExtendingDetailsLink, setIsExtendingDetailsLink] = useState(false);
    const [copySuccess,          setCopySuccess]          = useState(false);
    const [applicationDetails,   setApplicationDetails]   = useState(null);
    const [loadingDetails,       setLoadingDetails]       = useState(false);
    const [revealedIdNumber,     setRevealedIdNumber]     = useState("");
    const [revealingIdNumber,    setRevealingIdNumber]    = useState(false);
    const [detailsFilter,        setDetailsFilter]        = useState("All");
    const [resendDialogOpen,     setResendDialogOpen]     = useState(false);
    const [deleteDialogOpen,     setDeleteDialogOpen]     = useState(false);
    const [deleteConfirmation,   setDeleteConfirmation]   = useState("");
    const [isDeletingData,       setIsDeletingData]       = useState(false);
    const [resendEmail,          setResendEmail]          = useState("");
    const [updateApplicationEmail,setUpdateApplicationEmail]= useState(false);
    const [isResending,          setIsResending]          = useState(false);
    const [copyFieldKey,         setCopyFieldKey]         = useState("");

    /* modal */
    const [modalClient, setModalClient] = useState(null);
    const [modalOpen,   setModalOpen]   = useState(false);

    /* ── fetch ── */
    const fetchClients = useCallback(async () => {
        try {
            setError("");
            setIsRefreshing(true);
            const res = await fetch("/api/application-assistance?paid=true", { cache: "no-store" });
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            const normalized = (Array.isArray(data) ? data : []).map((c) => ({
                ...c,
                studentProgress: normalizeStudentProgress(c.studentProgress),
                universityApplications: (c.universityApplications || []).map((u) => ({
                    // Defaults for new fields that may not exist yet
                    applicationStatus: "Not Applied",
                    applicationEmail:  "",
                    studentNumber:     u.studentNumber || "",
                    universityPIN:     u.universityPIN || "",
                    universityPassword:u.universityPassword || "",
                    appliedDate:       u.appliedDate || null,
                    applicationResult: u.applicationResult || "",
                    rejectionReason:   u.rejectionReason || "",
                    progressStatus:    u.progressStatus || "Not Started",
                    notes:             u.notes || "",
                    ...u, // real data overwrites defaults
                })),
            }));
            setClients(normalized);
        } catch (e) {
            console.error(e);
            setError("Failed to load clients. Please try again.");
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => { fetchClients(); }, [fetchClients]);
    useEffect(() => {
        const onKey = (e) => { if (e.key === "Escape") closeModal(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    /* ── modal helpers ── */
    const openModal = async (client) => {
        setModalClient(JSON.parse(JSON.stringify(client)));
        setApplicationDetails(null);
        setRevealedIdNumber("");
        setModalOpen(true);
        document.body.style.overflow = "hidden";

        if (!client._id || client.detailsDataDeletedAt) return;
        try {
            setLoadingDetails(true);
            const res = await fetch(`/api/application-details/${client._id}`, {
                cache: "no-store",
            });
            if (!res.ok) throw new Error("Failed to fetch application details");
            setApplicationDetails(await res.json());
        } catch (e) {
            console.error(e);
            setApplicationDetails({ documents: [] });
            setError("Failed to load submitted documents.");
        } finally {
            setLoadingDetails(false);
        }
    };

    const closeModal = () => {
        setModalOpen(false);
        document.body.style.overflow = "";
        setTimeout(() => setModalClient(null), 300);
    };

    /* ── derived stats ── */
    const totalRevenue = useMemo(() =>
        clients.reduce((sum, c) => sum + (Number(c.amount) || 0), 0),
    [clients]);

    const totalUniTasks = useMemo(() =>
        clients.reduce((n, c) => n + (c.universityApplications || []).length, 0),
    [clients]);

    const notAppliedCount = useMemo(() =>
        clients.reduce((n, c) =>
            n + (c.universityApplications || []).filter(
                (u) => (u.applicationStatus || "Not Applied") === "Not Applied"
            ).length, 0),
    [clients]);

    const acceptedCount = useMemo(() =>
        clients.reduce((n, c) =>
            n + (c.universityApplications || []).filter(
                (u) => u.applicationStatus === "Accepted"
            ).length, 0),
    [clients]);

    const progressCounts = useMemo(() => ({
        notStarted: clients.filter((c) => normalizeStudentProgress(c.studentProgress) === "Not Started").length,
        inProgress: clients.filter((c) => normalizeStudentProgress(c.studentProgress) === "In Progress").length,
        done:       clients.filter((c) => normalizeStudentProgress(c.studentProgress) === "Done").length,
    }), [clients]);

    /* pending unapplied list for urgent banner */
    const urgentUnapplied = useMemo(() => {
        const items = [];
        clients.forEach((c) => {
            (c.universityApplications || []).forEach((u) => {
                if ((u.applicationStatus || "Not Applied") === "Not Applied") {
                    items.push({ client: c.fullName, uni: u.universityName });
                }
            });
        });
        return items.slice(0, 8);
    }, [clients]);

    /* ── filtered list ── */
    const filteredClients = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return clients.filter((c) => {
            if (normalizeStudentProgress(c.studentProgress) !== studentProgressFilter) return false;
            if (detailsFilter !== "All" && getDetailsLinkState(c) !== detailsFilter) return false;
            if (!term) return true;
            return (
                String(c.fullName    || "").toLowerCase().includes(term) ||
                String(c.email       || "").toLowerCase().includes(term) ||
                String(c.phoneNumber || "").toLowerCase().includes(term)
            );
        });
    }, [clients, searchTerm, studentProgressFilter, detailsFilter]);

    /* ── modal field update ── */
    const updateUniField = (index, field, value) => {
        setModalClient((prev) => {
            const apps = [...(prev.universityApplications || [])];
            const next = { ...apps[index], [field]: value };
            if (field === "applicationStatus" && value !== "Rejected") next.rejectionReason = "";
            apps[index] = next;
            return { ...prev, universityApplications: apps };
        });
    };

    const updateProgress = (value) => {
        setModalClient((prev) => ({
            ...prev,
            studentProgress: normalizeStudentProgress(value),
        }));
    };

    /* ── save ── */
    const saveModal = async () => {
        if (!modalClient) return;
        const clientId = modalClient._id;
        try {
            setError("");
            setIsSavingById((prev) => ({ ...prev, [clientId]: true }));
            const payload = {
                id: clientId,
                studentProgress: normalizeStudentProgress(modalClient.studentProgress),
                notes: modalClient.notes || "",
                universityApplications: (modalClient.universityApplications || []).map((item) => ({
                    universityName:    item.universityName    || "",
                    appliedDate:       item.appliedDate       || null,
                    universityPIN:     item.universityPIN     || "",
                    studentNumber:     item.studentNumber     || "",
                    universityPassword:item.universityPassword|| "",
                    applicationEmail:  item.applicationEmail  || "",
                    progressStatus:    item.progressStatus    || "Not Started",
                    applicationStatus: item.applicationStatus || "Not Applied",
                    applicationResult: item.applicationResult || "",
                    rejectionReason:   item.rejectionReason   || "",
                    notes:             item.notes             || "",
                })),
            };

            const res = await fetch("/api/application-assistance", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Save failed");
            const updated = await res.json();
            const nu = {
                ...updated,
                studentProgress: normalizeStudentProgress(updated.studentProgress),
            };
            setClients((prev) => prev.map((c) => (c._id === clientId ? nu : c)));
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 2500);
            closeModal();
        } catch (e) {
            console.error(e);
            setError("Failed to save. Please retry.");
        } finally {
            setIsSavingById((prev) => ({ ...prev, [clientId]: false }));
        }
    };

    const extendDetailsLink = async () => {
        if (!modalClient?._id) return;
        try {
            setIsExtendingDetailsLink(true);
            setError("");
            const res = await fetch(`/api/application-assistance/${modalClient._id}/details-link`, {
                method: "PATCH",
            });
            if (!res.ok) throw new Error("Extension failed");
            const updated = await res.json();
            setModalClient((prev) => ({ ...prev, detailsLinkExpiresAt: updated.detailsLinkExpiresAt }));
            setClients((prev) => prev.map((client) =>
                client._id === modalClient._id
                    ? { ...client, detailsLinkExpiresAt: updated.detailsLinkExpiresAt }
                    : client
            ));
        } catch (e) {
            console.error(e);
            setError("Failed to extend details link. Please retry.");
        } finally {
            setIsExtendingDetailsLink(false);
        }
    };

    const copyDetailsLink = async () => {
        const link = getDetailsLink(modalClient?.detailsToken);
        if (!link) return;
        try {
            await navigator.clipboard.writeText(link);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        } catch (e) {
            console.error(e);
            setError("Failed to copy details link.");
        }
    };

    const openOrDownloadDocument = async (storagePath, mode) => {
        if (!modalClient?._id || !storagePath) return;
        try {
            const res = await fetch(
                `/api/application-details/${modalClient._id}/documents/sign`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ storagePath, mode }),
                },
            );
            if (!res.ok) throw new Error("Failed to sign document");
            const { signedUrl } = await res.json();
            if (mode === "download") {
                window.location.assign(signedUrl);
            } else {
                window.open(signedUrl, "_blank", "noopener,noreferrer");
            }
        } catch (e) {
            console.error(e);
            setError("Failed to open document. Please retry.");
        }
    };

    const revealIdNumber = async () => {
        if (!modalClient?._id) return;
        try {
            setRevealingIdNumber(true);
            setError("");
            const res = await fetch(
                `/api/application-details/${modalClient._id}/reveal-id`,
                { method: "POST" },
            );
            if (!res.ok) throw new Error("Failed to reveal ID number");
            const { idNumber } = await res.json();
            setRevealedIdNumber(idNumber);
        } catch (e) {
            console.error(e);
            setError("Failed to reveal ID number.");
        } finally {
            setRevealingIdNumber(false);
        }
    };

    const reopenDetailsLink = async () => {
        if (!modalClient?._id) return;
        if (!window.confirm("This reopens the form for the student with a new link. The old link stops working.")) return;
        try {
            const res = await fetch(`/api/application-assistance/${modalClient._id}/details-link/reopen`, { method: "POST" });
            if (!res.ok) throw new Error("Reopen failed");
            const updated = await res.json();
            setModalClient((prev) => ({
                ...prev,
                detailsStatus: updated.detailsStatus,
                detailsSubmittedAt: null,
                detailsLinkExpiresAt: updated.detailsLinkExpiresAt,
                detailsLinkEmailedAt: null,
                detailsLinkEmailedTo: null,
                detailsLinkEmailStatus: null,
            }));
            setApplicationDetails((prev) => prev ? { ...prev, submittedAt: null } : prev);
            setClients((prev) => prev.map((client) => client._id === modalClient._id
                ? { ...client, detailsStatus: updated.detailsStatus, detailsSubmittedAt: null,
                    detailsLinkExpiresAt: updated.detailsLinkExpiresAt, detailsLinkEmailedAt: null,
                    detailsLinkEmailedTo: null, detailsLinkEmailStatus: null }
                : client));
            await fetchClients();
        } catch (e) {
            console.error(e);
            setError("Failed to reopen details link.");
        }
    };

    const regenerateDetailsLink = async () => {
        if (!modalClient?._id) return;
        if (!window.confirm("A new link will be generated and the old link will stop working immediately.")) return;
        try {
            const res = await fetch(`/api/application-assistance/${modalClient._id}/details-link/regenerate`, { method: "POST" });
            if (!res.ok) throw new Error("Regenerate failed");
            const updated = await res.json();
            setModalClient((prev) => ({
                ...prev,
                detailsStatus: updated.detailsStatus,
                detailsLinkExpiresAt: updated.detailsLinkExpiresAt,
            }));
            setClients((prev) => prev.map((client) => client._id === modalClient._id
                ? { ...client, detailsStatus: updated.detailsStatus, detailsLinkExpiresAt: updated.detailsLinkExpiresAt }
                : client));
            await fetchClients();
        } catch (e) {
            console.error(e);
            setError("Failed to regenerate details link.");
        }
    };

    const openResendDialog = () => {
        setResendEmail(modalClient?.detailsLinkEmailedTo || modalClient?.email || "");
        setUpdateApplicationEmail(false);
        setResendDialogOpen(true);
    };

    const openDeleteDataDialog = () => {
        setDeleteConfirmation("");
        setDeleteDialogOpen(true);
    };

    const deleteStudentData = async () => {
        if (!modalClient?._id) return;
        const reference = String(modalClient.paymentReference || "").trim();
        const confirmation = deleteConfirmation.trim();
        if (confirmation !== "DELETE" && (!reference || confirmation !== reference)) {
            setError("Type DELETE or the student's reference to confirm.");
            return;
        }
        if (!window.confirm("Delete the student's personal details and documents permanently?")) return;
        try {
            setIsDeletingData(true);
            setError("");
            const res = await fetch(`/api/application-assistance/${modalClient._id}/delete-data`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ confirmation }),
            });
            if (!res.ok) throw new Error("Delete failed");
            const deletedAt = new Date().toISOString();
            setModalClient((prev) => ({
                ...prev,
                detailsDataDeletedAt: deletedAt,
                detailsDataDeletedReason: "admin_request",
            }));
            setApplicationDetails(null);
            setRevealedIdNumber("");
            setDeleteDialogOpen(false);
            setClients((prev) => prev.map((client) =>
                client._id === modalClient._id
                    ? { ...client, detailsDataDeletedAt: deletedAt, detailsDataDeletedReason: "admin_request" }
                    : client
            ));
        } catch (e) {
            console.error(e);
            setError("Failed to delete student data.");
        } finally {
            setIsDeletingData(false);
        }
    };

    const sendResendEmail = async () => {
        if (!modalClient?._id) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resendEmail.trim())) {
            setError("Enter a valid email address.");
            return;
        }
        try {
            setIsResending(true);
            setError("");
            const res = await fetch(`/api/application-assistance/${modalClient._id}/details-link/resend-email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: resendEmail.trim(),
                    updateApplicationEmail,
                }),
            });
            if (!res.ok) throw new Error("Email send failed");
            setModalClient((prev) => ({
                ...prev,
                ...(updateApplicationEmail ? { email: resendEmail.trim() } : {}),
                detailsLinkEmailStatus: "sent",
                detailsLinkEmailedAt: new Date().toISOString(),
                detailsLinkEmailedTo: resendEmail.trim(),
            }));
            setResendDialogOpen(false);
            await fetchClients();
        } catch (e) {
            console.error(e);
            setError("Failed to send details link email.");
        } finally {
            setIsResending(false);
        }
    };

    const openWhatsApp = async () => {
        if (!modalClient?._id) return;
        try {
            const res = await fetch(`/api/application-assistance/${modalClient._id}/details-link/whatsapp`, {
                method: "POST",
            });
            if (!res.ok) {
                const result = await res.json().catch(() => ({}));
                throw new Error(result.error || "WhatsApp link failed");
            }
            const { url } = await res.json();
            window.open(url, "_blank", "noopener,noreferrer");
        } catch (e) {
            console.error(e);
            setError(e.message || "Could not open WhatsApp.");
        }
    };

    const copyFieldValue = async (key, value) => {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(String(value));
            setCopyFieldKey(key);
            setTimeout(() => setCopyFieldKey(""), 1800);
        } catch (e) {
            console.error(e);
            setError("Failed to copy value.");
        }
    };

    const isSavingModal = modalClient ? Boolean(isSavingById[modalClient._id]) : false;

    /* ─────────────────────────────────────────────────
       RENDER
    ───────────────────────────────────────────────── */
    return (
        <div className={styles.root}>

            {/* ── TOP BAR ── */}
            <header className={styles.topBar}>
                <div className={styles.topBarInner}>
                    <button className={styles.backBtn} onClick={() => router.push("/dashboard")}>
                        <FiArrowLeft />
                        <span>Dashboard</span>
                    </button>
                    <div className={styles.topBarTitle}>
                        <h1>Work Board</h1>
                        <span className={styles.topBarSub}>Application Assistance</span>
                    </div>
                    <button
                        className={`${styles.refreshBtn} ${isRefreshing ? styles.spinning : ""}`}
                        onClick={fetchClients}
                        disabled={isRefreshing}
                    >
                        <FiRefreshCw />
                        <span>{isRefreshing ? "Refreshing…" : "Refresh"}</span>
                    </button>
                </div>
            </header>

            <main className={styles.main}>

                {/* ── BANNERS ── */}
                {error && (
                    <div className={styles.errorBanner}>
                        <FiAlertCircle />
                        {error}
                        <button className={styles.bannerClose} onClick={() => setError("")}><FiX /></button>
                    </div>
                )}
                {saveSuccess && (
                    <div className={styles.successBanner}>
                        <FiCheckCircle />
                        Changes saved successfully.
                    </div>
                )}

                {/* ── STATS ROW ── */}
                <div className={styles.statsRow}>
                    {[
                        {
                            label: "Total Clients",
                            value: clients.length,
                            color: "#00563b",
                            icon: <FiUser />,
                            suffix: "",
                        },
                        {
                            label: "Total Revenue",
                            value: formatCurrency(totalRevenue, clients[0]?.currency || "R"),
                            color: "#00563b",
                            icon: <FiDollarSign />,
                            isString: true,
                        },
                        {
                            label: "Not Applied",
                            value: notAppliedCount,
                            color: "#b45309",
                            icon: <FiAlertTriangle />,
                            suffix: " unis",
                        },
                        {
                            label: "Accepted",
                            value: acceptedCount,
                            color: "#00563b",
                            icon: <FiAward />,
                            suffix: "",
                        },
                        {
                            label: "Total Unis",
                            value: totalUniTasks,
                            color: "#6366f1",
                            icon: <FiList />,
                            suffix: "",
                        },
                    ].map((s, i) => (
                        <div key={s.label} className={styles.statCard} style={{ animationDelay: `${i * 0.06}s` }}>
                            <div className={styles.statIconWrap} style={{ background: `${s.color}14`, color: s.color }}>
                                {s.icon}
                            </div>
                            <div>
                                <p className={styles.statLabel}>{s.label}</p>
                                <strong className={s.isString ? styles.statValueSmall : styles.statValue}>
                                    {s.isString ? s.value : `${s.value}${s.suffix || ""}`}
                                </strong>
                            </div>
                        </div>
                    ))}
                </div>

                {/* ── URGENT BANNER — unapplied unis ── */}
                {!loading && urgentUnapplied.length > 0 && (
                    <div className={styles.urgentBanner}>
                        <FiAlertTriangle className={styles.urgentBannerIcon} />
                        <div>
                            <p className={styles.urgentBannerTitle}>
                                {notAppliedCount} universit{notAppliedCount === 1 ? "y" : "ies"} still not applied
                            </p>
                            <p className={styles.urgentBannerBody}>
                                These universities have not been applied to yet. Open each client to update their status.
                            </p>
                            <div className={styles.urgentBannerItems}>
                                {urgentUnapplied.map((item, i) => (
                                    <span key={i} className={styles.urgentBannerItem}>
                                        {item.client} → {item.uni}
                                    </span>
                                ))}
                                {notAppliedCount > 8 && (
                                    <span className={styles.urgentBannerItem}>+{notAppliedCount - 8} more</span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── TOOLBAR ── */}
                <div className={styles.toolbar}>
                    <div className={styles.searchWrap}>
                        <FiSearch className={styles.searchIcon} />
                        <input
                            className={styles.searchInput}
                            placeholder="Search by name, email, or phone…"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button className={styles.searchClear} onClick={() => setSearchTerm("")}><FiX /></button>
                        )}
                    </div>
                    <div className={styles.filterTabs}>
                        {STUDENT_PROGRESS_OPTIONS.map((opt) => (
                            <button
                                key={opt}
                                className={`${styles.filterTab} ${studentProgressFilter === opt ? styles.filterTabActive : ""}`}
                                onClick={() => setStudentProgressFilter(opt)}
                            >
                                {opt}
                                <span className={styles.filterCount}>
                                    {opt === "Not Started" && progressCounts.notStarted}
                                    {opt === "In Progress" && progressCounts.inProgress}
                                    {opt === "Done"        && progressCounts.done}
                                </span>
                            </button>
                        ))}
                    </div>
                    <select
                        className={styles.detailsFilterSelect}
                        value={detailsFilter}
                        onChange={(e) => setDetailsFilter(e.target.value)}
                        aria-label="Filter by details status"
                    >
                        {DETAILS_FILTER_OPTIONS.map((option) => (
                            <option key={option} value={option}>Details: {option}</option>
                        ))}
                    </select>
                </div>

                {/* ── CLIENT LIST ── */}
                {loading ? (
                    <div className={styles.skeletonList}>
                        {[1,2,3,4,5].map((n) => <SkeletonCard key={n} />)}
                    </div>
                ) : filteredClients.length === 0 ? (
                    <div className={styles.emptyState}>
                        <FiUser className={styles.emptyIcon} />
                        <p>No clients found for this filter.</p>
                    </div>
                ) : (
                    <div className={styles.clientList}>
                        {filteredClients.map((client, i) => {
                            const apps        = client.universityApplications || [];
                            const applied     = apps.filter((u) => (u.applicationStatus || "Not Applied") !== "Not Applied").length;
                            const pct         = apps.length > 0 ? Math.round((applied / apps.length) * 100) : 0;
                            const unapplied   = apps.filter((u) => (u.applicationStatus || "Not Applied") === "Not Applied").length;
                            return (
                                <div
                                    key={client._id}
                                    className={styles.clientRow}
                                    style={{ animationDelay: `${i * 0.04}s` }}
                                >
                                    <div className={styles.clientRowLeft}>
                                        <div className={styles.clientAvatar}>
                                            {(client.fullName || "?")[0].toUpperCase()}
                                        </div>
                                        <div className={styles.clientInfo}>
                                            <h3 className={styles.clientName}>{client.fullName}</h3>
                                            <p className={styles.clientMeta}>{client.email}</p>
                                            <p className={styles.clientMeta}>
                                                {client.phoneNumber || "No phone"} · {client.planName || client.planId || "N/A"}
                                            </p>
                                            {unapplied > 0 && (
                                                <span className={styles.unappliedWarning}>
                                                    <FiAlertTriangle style={{ fontSize: "0.65rem" }} />
                                                    {unapplied} not applied
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className={styles.clientRowMid}>
                                        <ProgressBadge value={client.studentProgress} />
                                        <span className={styles.detailsStatusBadge}>
                                            Details: {getDetailsLinkState(client)}
                                        </span>
                                        <div className={styles.progressBarWrap}>
                                            <div className={styles.progressBarTrack}>
                                                <div className={styles.progressBarFill} style={{ width: `${pct}%` }} />
                                            </div>
                                            <span className={styles.progressBarLabel}>{applied}/{apps.length} applied</span>
                                        </div>
                                    </div>

                                    <div className={styles.clientRowRight}>
                                        <span className={styles.amountTag}>
                                            {formatCurrency(client.amount, client.currency || "R")}
                                        </span>
                                        <span className={styles.paidBadge}>Paid</span>
                                        <button className={styles.editBtn} onClick={() => openModal(client)}>
                                            <FiEdit3 />
                                            Edit
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* ══════════════════════════════════════════
                MODAL
            ══════════════════════════════════════════ */}
            {(modalOpen || modalClient) && (
                <>
                    <div
                        className={`${styles.overlay} ${modalOpen ? styles.overlayVisible : ""}`}
                        onClick={closeModal}
                    />

                    <div className={`${styles.modal} ${modalOpen ? styles.modalOpen : ""}`}>
                        {modalClient && (
                            <div className={styles.modalInner}>

                                {/* Header */}
                                <div className={styles.modalHeader}>
                                    <div className={styles.modalHeaderLeft}>
                                        <div className={styles.modalAvatar}>
                                            {(modalClient.fullName || "?")[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <p className={styles.modalEyebrow}>Editing client</p>
                                            <h2 className={styles.modalTitle}>{modalClient.fullName}</h2>
                                            <p className={styles.modalSub}>
                                                {modalClient.email} · {modalClient.phoneNumber || "No phone"}
                                            </p>
                                        </div>
                                    </div>
                                    <button className={styles.modalClose} onClick={closeModal}><FiX /></button>
                                </div>

                                {/* Info strip */}
                                <div className={styles.modalInfoStrip}>
                                    <div className={styles.infoStripItem}>
                                        <span className={styles.infoStripLabel}>Plan</span>
                                        <span className={styles.infoStripValue}>{modalClient.planName || modalClient.planId || "N/A"}</span>
                                    </div>
                                    <div className={styles.infoStripDivider} />
                                    <div className={styles.infoStripItem}>
                                        <span className={styles.infoStripLabel}>Reference</span>
                                        <span className={styles.infoStripValue}>{modalClient.paymentReference || "N/A"}</span>
                                    </div>
                                    <div className={styles.infoStripDivider} />
                                    <div className={styles.infoStripItem}>
                                        <span className={styles.infoStripLabel}>Amount Paid</span>
                                        <span className={`${styles.infoStripValue} ${styles.infoStripGreen}`}>
                                            {formatCurrency(modalClient.amount, modalClient.currency || "R")}
                                        </span>
                                    </div>
                                    <div className={styles.infoStripDivider} />
                                    <div className={styles.infoStripItem}>
                                        <span className={styles.infoStripLabel}>Universities</span>
                                        <span className={styles.infoStripValue}>
                                            {(modalClient.universityApplications || []).length}
                                        </span>
                                    </div>
                                    <div className={styles.infoStripDivider} />
                                    <div className={styles.infoStripItem}>
                                        <span className={styles.infoStripLabel}>Not Applied</span>
                                        <span className={styles.infoStripValue} style={{ color: "var(--amber)" }}>
                                            {(modalClient.universityApplications || []).filter(
                                                (u) => (u.applicationStatus || "Not Applied") === "Not Applied"
                                            ).length}
                                        </span>
                                    </div>
                                </div>

                                {/* Body */}
                                <div className={styles.modalBody}>

                                    {/* Overall progress */}
                                    <div className={styles.modalSection}>
                                        <h3 className={styles.modalSectionTitle}>Overall Student Progress</h3>
                                        <div className={styles.progressBtns}>
                                            {STUDENT_PROGRESS_OPTIONS.map((opt) => (
                                                <button
                                                    key={opt}
                                                    className={`${styles.progressOptBtn} ${
                                                        normalizeStudentProgress(modalClient.studentProgress) === opt
                                                            ? styles.progressOptBtnActive : ""
                                                    }`}
                                                    onClick={() => updateProgress(opt)}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* General notes */}
                                    <div className={styles.modalSection}>
                                        <h3 className={styles.modalSectionTitle}>General Notes</h3>
                                        <textarea
                                            className={styles.notesTextarea}
                                            placeholder="Add any general notes about this client…"
                                            value={modalClient.notes || ""}
                                            onChange={(e) =>
                                                setModalClient((prev) => ({ ...prev, notes: e.target.value }))
                                            }
                                        />
                                    </div>

                                    {/* Details link */}
                                    <div className={styles.modalSection}>
                                        <h3 className={styles.modalSectionTitle}>Details Link</h3>
                                        {modalClient.detailsDataDeletedAt ? (
                                            <div className={styles.deletedDataBanner}>
                                                Student data deleted on {new Date(modalClient.detailsDataDeletedAt).toLocaleString()}
                                            </div>
                                        ) : null}
                                        <div className={styles.detailsLinkCard}>
                                            <div className={styles.detailsLinkRow}>
                                                <input
                                                    className={styles.detailsLinkInput}
                                                    value={getDetailsLink(modalClient.detailsToken) || "No details link available"}
                                                    readOnly
                                                />
                                                <button
                                                    className={styles.copyLinkBtn}
                                                    onClick={copyDetailsLink}
                                                    disabled={!modalClient.detailsToken}
                                                >
                                                    <FiCopy />
                                                    {copySuccess ? "Copied" : "Copy"}
                                                </button>
                                            </div>
                                            <div className={styles.detailsLinkMeta}>
                                                <span>
                                                    <strong>State:</strong> {getDetailsLinkState(modalClient)}
                                                </span>
                                                <span>
                                                    <strong>Email:</strong> {getEmailStatus(modalClient)}
                                                </span>
                                                <span>
                                                    <strong>Expires:</strong>{" "}
                                                    {modalClient.detailsLinkExpiresAt
                                                        ? new Date(modalClient.detailsLinkExpiresAt).toLocaleString()
                                                        : "Not set"}
                                                </span>
                                            </div>
                                            <div className={styles.detailsLinkActions}>
                                                {!modalClient.detailsDataDeletedAt && (
                                                    <>
                                                        <button className={styles.dangerBtn} onClick={openDeleteDataDialog}>
                                                            Delete student data now
                                                        </button>
                                                        <button className={styles.extendLinkBtn} onClick={extendDetailsLink} disabled={isExtendingDetailsLink}>
                                                            {isExtendingDetailsLink ? "Extending…" : "Extend 30 days"}
                                                        </button>
                                                        {modalClient.detailsStatus === "submitted" ? (
                                                            <button className={styles.extendLinkBtn} onClick={reopenDetailsLink}>Reopen</button>
                                                        ) : (
                                                            <button className={styles.extendLinkBtn} onClick={regenerateDetailsLink}>Regenerate</button>
                                                        )}
                                                        <button className={styles.extendLinkBtn} onClick={openResendDialog}>Resend email</button>
                                                        <button className={styles.extendLinkBtn} onClick={openWhatsApp}>Send via WhatsApp</button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {!modalClient.detailsDataDeletedAt && ["in_progress", "submitted"].includes(modalClient.detailsStatus) && (
                                        <div className={styles.modalSection}>
                                            <div className={styles.uniSectionHeader}>
                                                <h3 className={styles.modalSectionTitle}>Student Details</h3>
                                                <button className={styles.printBtn} onClick={() => window.print()}>
                                                    <FiFileText /> Print summary
                                                </button>
                                            </div>

                                            {isStudentUnder18(applicationDetails?.personal?.dateOfBirth) && (
                                                <div className={styles.under18Banner}>
                                                    <FiAlertTriangle /> Student is under 18. Guardian consent/details should be reviewed.
                                                </div>
                                            )}

                                            {loadingDetails ? (
                                                <p className={styles.detailsEmptyState}>Loading student details…</p>
                                            ) : (
                                                <>
                                                    {applicationDetails?.courseChoices?.length > 0 &&
                                                        applicationDetails.courseChoices.map((uni, uniIndex) => (
                                                            <div className={styles.detailCard} key={`${uni.universityName}-${uniIndex}`}>
                                                                <h4>{uni.universityName || `University ${uniIndex + 1}`}</h4>
                                                                {(uni.choices || []).map((choice, choiceIndex) => (
                                                                    <DetailField
                                                                        key={`${choice.courseName}-${choiceIndex}`}
                                                                        label={`${choiceIndex + 1}${choiceIndex === 0 ? "st" : choiceIndex === 1 ? "nd" : choiceIndex === 2 ? "rd" : "th"} choice`}
                                                                        value={`${choice.courseName || "Not selected"}${choice.source ? ` (${choice.source === "custom" ? "Custom" : "Database"})` : ""}`}
                                                                        copyKey={`course-${uniIndex}-${choiceIndex}`}
                                                                        copyFieldValue={copyFieldValue}
                                                                        copyFieldKey={copyFieldKey}
                                                                        missing={modalClient.detailsStatus === "in_progress" && !choice.courseName}
                                                                    />
                                                                ))}
                                                            </div>
                                                        ))}

                                                    <div className={styles.detailGrid}>
                                                        <div className={styles.detailCard}>
                                                            <h4>Personal</h4>
                                                            <DetailField label="First name" value={applicationDetails?.personal?.firstName} copyKey="firstName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} missing={modalClient.detailsStatus === "in_progress" && !applicationDetails?.personal?.firstName} />
                                                            <DetailField label="Last name" value={applicationDetails?.personal?.lastName} copyKey="lastName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} missing={modalClient.detailsStatus === "in_progress" && !applicationDetails?.personal?.lastName} />
                                                            <DetailField label="ID number" value={revealedIdNumber || (applicationDetails?.personal?.idNumberLast4 ? `•••••••••${applicationDetails.personal.idNumberLast4}` : "")} copyKey="idNumber" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} allowCopy={Boolean(revealedIdNumber)} sensitive={true} missing={modalClient.detailsStatus === "in_progress" && !applicationDetails?.personal?.idNumberLast4} />
                                                            <DetailField label="Date of birth" value={formatDateValue(applicationDetails?.personal?.dateOfBirth)} copyKey="dateOfBirth" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Phone" value={applicationDetails?.personal?.phoneNumber} copyKey="phone" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Email" value={applicationDetails?.personal?.email} copyKey="detailsEmail" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>

                                                        <div className={styles.detailCard}>
                                                            <h4>Guardian</h4>
                                                            <DetailField label="First name" value={applicationDetails?.guardian?.firstName} copyKey="guardianFirstName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Last name" value={applicationDetails?.guardian?.lastName} copyKey="guardianLastName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Relationship" value={applicationDetails?.guardian?.relationship} copyKey="guardianRelationship" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Phone" value={applicationDetails?.guardian?.phoneNumber} copyKey="guardianPhone" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Email" value={applicationDetails?.guardian?.email} copyKey="guardianEmail" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Residential address" value={applicationDetails?.guardian?.residentialAddress} copyKey="guardianAddress" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>

                                                        <div className={styles.detailCard}>
                                                            <h4>Address</h4>
                                                            <DetailField label="Street" value={applicationDetails?.address?.streetAddress} copyKey="street" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Suburb" value={applicationDetails?.address?.suburb} copyKey="suburb" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Town" value={applicationDetails?.address?.town} copyKey="town" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Province" value={applicationDetails?.address?.province} copyKey="province" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Postal code" value={applicationDetails?.address?.postalCode} copyKey="postalCode" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>

                                                        <div className={styles.detailCard}>
                                                            <h4>Current status & school</h4>
                                                            <DetailField label="Current status" value={applicationDetails?.currentStatus} copyKey="currentStatus" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="School" value={applicationDetails?.school?.schoolName} copyKey="schoolName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="School location" value={applicationDetails?.school?.schoolLocation} copyKey="schoolLocation" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Matric year" value={applicationDetails?.school?.matricYear} copyKey="matricYear" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="High school status" value={applicationDetails?.school?.highSchoolStatus} copyKey="highSchoolStatus" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>

                                                        <div className={styles.detailCard}>
                                                            <h4>Higher education</h4>
                                                            <DetailField label="Institution" value={applicationDetails?.higherEducation?.institutionName} copyKey="institutionName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Institution type" value={applicationDetails?.higherEducation?.institutionType} copyKey="institutionType" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Qualification" value={applicationDetails?.higherEducation?.qualificationName} copyKey="qualificationName" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Year of study" value={applicationDetails?.higherEducation?.yearOfStudy} copyKey="yearOfStudy" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Student number" value={applicationDetails?.higherEducation?.studentNumber} copyKey="higherStudentNumber" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>

                                                        <div className={styles.detailCard}>
                                                            <h4>Consent & dates</h4>
                                                            <DetailField label="POPIA accepted" value={applicationDetails?.consent?.acceptedPopia == null ? "" : applicationDetails.consent.acceptedPopia ? "Yes" : "No"} copyKey="popia" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Accepted date" value={formatDateValue(applicationDetails?.consent?.acceptedAt)} copyKey="acceptedAt" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Guardian consent" value={applicationDetails?.consent?.guardianConsent == null ? "" : applicationDetails.consent.guardianConsent ? "Yes" : "No"} copyKey="guardianConsent" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Submitted date" value={formatDateValue(applicationDetails?.submittedAt)} copyKey="submittedAt" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                            <DetailField label="Last saved" value={formatDateValue(applicationDetails?.lastSavedAt)} copyKey="lastSavedAt" copyFieldValue={copyFieldValue} copyFieldKey={copyFieldKey} />
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                            {resendDialogOpen && (
                                                <>
                                                    <div className={styles.overlayVisible} onClick={() => setResendDialogOpen(false)} />
                                                    <div className={styles.resendDialog} role="dialog" aria-modal="true">
                                                        <h3>Resend details link</h3>
                                                        <label className={styles.resendLabel}>Email address</label>
                                                        <input
                                                            type="email"
                                                            className={styles.resendInput}
                                                            value={resendEmail}
                                                            onChange={(e) => setResendEmail(e.target.value)}
                                                        />
                                                        <label className={styles.resendCheckbox}>
                                                            <input
                                                                type="checkbox"
                                                                checked={updateApplicationEmail}
                                                                onChange={(e) => setUpdateApplicationEmail(e.target.checked)}
                                                            />
                                                            Also update the student email on this application
                                                        </label>
                                                        <div className={styles.resendActions}>
                                                            <button className={styles.cancelBtn} onClick={() => setResendDialogOpen(false)}>Cancel</button>
                                                            <button className={styles.saveBtn} onClick={sendResendEmail} disabled={isResending}>
                                                                {isResending ? "Sending…" : "Send email"}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                            {deleteDialogOpen && (
                                                <>
                                                    <div className={styles.overlayVisible} onClick={() => setDeleteDialogOpen(false)} />
                                                    <div className={styles.resendDialog} role="dialog" aria-modal="true">
                                                        <h3>Delete student data</h3>
                                                        <p className={styles.deleteWarning}>
                                                            This permanently deletes application details and uploaded documents. Payment and progress history will remain.
                                                        </p>
                                                        <label className={styles.resendLabel}>
                                                            Type DELETE or the student reference
                                                        </label>
                                                        <input
                                                            className={styles.resendInput}
                                                            value={deleteConfirmation}
                                                            onChange={(e) => setDeleteConfirmation(e.target.value)}
                                                            autoComplete="off"
                                                        />
                                                        <div className={styles.resendActions}>
                                                            <button className={styles.cancelBtn} onClick={() => setDeleteDialogOpen(false)}>Cancel</button>
                                                            <button className={styles.dangerBtn} onClick={deleteStudentData} disabled={isDeletingData}>
                                                                {isDeletingData ? "Deleting…" : "Delete permanently"}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}

                                    {/* Submitted documents */}
                                    {!modalClient.detailsDataDeletedAt && <div className={styles.modalSection}>
                                        <h3 className={styles.modalSectionTitle}>Documents</h3>
                                        {loadingDetails ? (
                                            <p className={styles.detailsEmptyState}>Loading documents…</p>
                                        ) : (applicationDetails?.documents || []).length === 0 ? (
                                            <p className={styles.detailsEmptyState}>No documents submitted.</p>
                                        ) : (
                                            <div className={styles.documentList}>
                                                {(applicationDetails.documents || []).map((document, index) => (
                                                    <div
                                                        className={styles.documentRow}
                                                        key={`${document.storagePath}-${index}`}
                                                    >
                                                        <div className={styles.documentInfo}>
                                                            <span className={styles.documentType}>
                                                                {formatDocumentType(document.type)}
                                                            </span>
                                                            <strong className={styles.documentName}>
                                                                {document.originalName}
                                                            </strong>
                                                            <span className={styles.documentMeta}>
                                                                {formatDocumentSize(document.sizeBytes)}
                                                                {document.uploadedAt
                                                                    ? ` · ${new Date(document.uploadedAt).toLocaleString()}`
                                                                    : ""}
                                                            </span>
                                                        </div>
                                                        <div className={styles.documentActions}>
                                                            <button
                                                                className={styles.documentBtn}
                                                                onClick={() => openOrDownloadDocument(document.storagePath, "view")}
                                                            >
                                                                <FiEye />
                                                                View
                                                            </button>
                                                            <button
                                                                className={styles.documentBtn}
                                                                onClick={() => openOrDownloadDocument(document.storagePath, "download")}
                                                            >
                                                                <FiDownload />
                                                                Download
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className={styles.idRevealCard}>
                                            {revealedIdNumber ? (
                                                <span className={styles.revealedIdNumber}>
                                                    {revealedIdNumber}
                                                </span>
                                            ) : (
                                                <button
                                                    className={styles.revealIdBtn}
                                                    onClick={revealIdNumber}
                                                    disabled={revealingIdNumber}
                                                >
                                                    {revealingIdNumber ? "Revealing…" : "Reveal ID number"}
                                                </button>
                                            )}
                                        </div>
                                    </div>}

                                    {/* University applications */}
                                    <div className={styles.modalSection}>
                                        <div className={styles.uniSectionHeader}>
                                            <h3 className={styles.modalSectionTitle}>University Applications</h3>
                                            <span className={styles.uniCount}>
                                                {(modalClient.universityApplications || []).length} universities
                                            </span>
                                        </div>

                                        <div className={styles.uniGrid}>
                                            {(modalClient.universityApplications || []).map((item, index) => {
                                                const isNotApplied = (item.applicationStatus || "Not Applied") === "Not Applied";
                                                return (
                                                    <div
                                                        key={`${item.universityName}-${index}`}
                                                        className={`${styles.uniCard} ${isNotApplied ? styles.uniCardNotApplied : ""}`}
                                                    >
                                                        {/* Card top */}
                                                        <div className={styles.uniCardTop}>
                                                            <div className={styles.uniCardTopLeft}>
                                                                <div className={styles.uniIndexBadge}>
                                                                    {String(index + 1).padStart(2, "0")}
                                                                </div>
                                                                <div>
                                                                    <h4 className={styles.uniName}>{item.universityName}</h4>
                                                                    <div className={styles.uniPillRow}>
                                                                        <AppStatusPill status={item.applicationStatus || "Not Applied"} />
                                                                        <UniStatusPill status={item.progressStatus} />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            {/* Application status quick-select */}
                                                            <select
                                                                className={`${styles.uniQuickSelect} ${
                                                                    item.applicationStatus === "Accepted"   ? styles.selectDone :
                                                                    item.applicationStatus === "Applied"    ? styles.selectPending :
                                                                    item.applicationStatus === "Rejected"   ? styles.selectRejected :
                                                                    styles.selectNotApplied
                                                                }`}
                                                                value={item.applicationStatus || "Not Applied"}
                                                                onChange={(e) => updateUniField(index, "applicationStatus", e.target.value)}
                                                            >
                                                                {APPLICATION_STATUS_OPTIONS.map((opt) => (
                                                                    <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {/* Fields grid */}
                                                        <div className={styles.uniFieldsGrid}>

                                                            {/* Applied date */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiCalendar className={styles.uniFieldIcon} />
                                                                    Date Applied
                                                                </label>
                                                                <input
                                                                    type="date"
                                                                    className={styles.uniFieldInput}
                                                                    value={toDateInputValue(item.appliedDate)}
                                                                    onChange={(e) => updateUniField(index, "appliedDate", e.target.value || null)}
                                                                />
                                                            </div>

                                                            {/* Student number */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiHash className={styles.uniFieldIcon} />
                                                                    Student Number
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    className={styles.uniFieldInput}
                                                                    placeholder="e.g. 202301234"
                                                                    value={item.studentNumber || ""}
                                                                    onChange={(e) => updateUniField(index, "studentNumber", e.target.value)}
                                                                />
                                                            </div>

                                                            {/* PIN */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiLock className={styles.uniFieldIcon} />
                                                                    PIN / Code
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    className={styles.uniFieldInput}
                                                                    placeholder="e.g. 12345"
                                                                    value={item.universityPIN || ""}
                                                                    onChange={(e) => updateUniField(index, "universityPIN", e.target.value)}
                                                                />
                                                            </div>

                                                            {/* Application email */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiMail className={styles.uniFieldIcon} />
                                                                    Email Used
                                                                </label>
                                                                <input
                                                                    type="email"
                                                                    className={styles.uniFieldInput}
                                                                    placeholder="email@example.com"
                                                                    value={item.applicationEmail || ""}
                                                                    onChange={(e) => updateUniField(index, "applicationEmail", e.target.value)}
                                                                />
                                                            </div>

                                                            {/* Portal password */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiLock className={styles.uniFieldIcon} />
                                                                    Portal Password
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    className={styles.uniFieldInput}
                                                                    placeholder="Portal password"
                                                                    value={item.universityPassword || ""}
                                                                    onChange={(e) => updateUniField(index, "universityPassword", e.target.value)}
                                                                />
                                                            </div>

                                                            {/* Progress status (internal workflow) */}
                                                            <div className={styles.uniFieldGroup}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiClock className={styles.uniFieldIcon} />
                                                                    Task Progress
                                                                </label>
                                                                <select
                                                                    className={`${styles.uniFieldInput} ${
                                                                        item.progressStatus === "Done"    ? styles.selectDone :
                                                                        item.progressStatus === "Pending" ? styles.selectPending :
                                                                        styles.selectDefault
                                                                    }`}
                                                                    value={item.progressStatus || "Not Started"}
                                                                    onChange={(e) => updateUniField(index, "progressStatus", e.target.value)}
                                                                >
                                                                    {PROGRESS_OPTIONS.map((opt) => (
                                                                        <option key={opt} value={opt}>{opt}</option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            {/* Rejection reason — only when rejected */}
                                                            {item.applicationStatus === "Rejected" && (
                                                                <div className={`${styles.uniFieldGroup} ${styles.uniFieldGroupFull}`}>
                                                                    <label className={styles.uniFieldLabel}>
                                                                        <FiAlertCircle className={styles.uniFieldIcon} />
                                                                        Rejection Reason
                                                                    </label>
                                                                    <input
                                                                        type="text"
                                                                        className={`${styles.uniFieldInput} ${styles.inputRejected}`}
                                                                        placeholder="Enter reason for rejection…"
                                                                        value={item.rejectionReason || ""}
                                                                        onChange={(e) => updateUniField(index, "rejectionReason", e.target.value)}
                                                                    />
                                                                </div>
                                                            )}

                                                            {/* Per-university notes */}
                                                            <div className={`${styles.uniFieldGroup} ${styles.uniFieldGroupFull}`}>
                                                                <label className={styles.uniFieldLabel}>
                                                                    <FiFileText className={styles.uniFieldIcon} />
                                                                    Notes
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    className={styles.uniFieldInput}
                                                                    placeholder="Any notes for this university…"
                                                                    value={item.notes || ""}
                                                                    onChange={(e) => updateUniField(index, "notes", e.target.value)}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Footer */}
                                <div className={styles.modalFooter}>
                                    <button className={styles.cancelBtn} onClick={closeModal}>Cancel</button>
                                    <button className={styles.saveBtn} onClick={saveModal} disabled={isSavingModal}>
                                        <FiSave />
                                        {isSavingModal ? "Saving…" : "Save changes"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}