"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import styles from "../../universities.module.css";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiAward,
    FiBarChart2,
    FiBookOpen,
    FiCheckCircle,
    FiCircle,
    FiCreditCard,
    FiFileText,
    FiGlobe,
    FiHome,
    FiInfo,
    FiLoader,
    FiMail,
    FiMapPin,
    FiPhone,
    FiPlus,
    FiSave,
    FiTrash2,
    FiType,
    FiUploadCloud,
    FiX,
} from "react-icons/fi";

/* Design-only helpers */
function Card({ icon: Icon, title, desc, action, children }) {
    return (
        <section className={styles.card}>
            <header className={styles.cardHead}>
                <span className={styles.cardIcon}>
                    <Icon />
                </span>
                <div className={styles.cardTitle}>
                    <h3>{title}</h3>
                    {desc && <p>{desc}</p>}
                </div>
                {action}
            </header>
            <div className={styles.cardBody}>{children}</div>
        </section>
    );
}

function Field({ label, icon: Icon, required, fullRow, children }) {
    return (
        <label className={`${styles.field} ${fullRow ? styles.fullRow : ""}`}>
            <span className={styles.label}>
                {label}
                {required && <span className={styles.required}>*</span>}
            </span>
            <span
                className={`${styles.control} ${Icon ? "" : styles.controlPlain}`}
            >
                {Icon && <Icon className={styles.controlIcon} />}
                {children}
            </span>
        </label>
    );
}

export default function EditUniversityPage() {
    const router = useRouter();
    const params = useParams();
    const universityId = params.id;

    const [formData, setFormData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadingPDF, setUploadingPDF] = useState(false);
    const [imageError, setImageError] = useState(null);
    const [receivedImageUrl, setReceivedImageUrl] = useState("");
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchUniversity();
    }, [universityId]);

    const fetchUniversity = async () => {
        try {
            setError(null);
            const res = await fetch(`/api/universities?id=${universityId}`);

            if (!res.ok) throw new Error("Failed to fetch university");

            const data = await res.json();
            setFormData(data);
        } catch (err) {
            console.error("Error fetching university:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleImageUpload = async (file) => {
        if (!file) return;

        // Validate file size (5MB max for images)
        const maxImageSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxImageSize) {
            setImageError(
                `Image too large. Max size: 5MB. Got: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
            );
            return;
        }

        setUploadingImage(true);
        setImageError(null);
        const oldImageUrl = formData?.image; // Keep track of old image
        try {
            const form = new FormData();
            form.append("file", file);

            const res = await fetch("/api/upload/image", {
                method: "POST",
                body: form,
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err?.message || "Upload failed");
            }

            const data = await res.json();
            // Save received URL to formData and display
            console.log("[Edit] Image uploaded, URL:", data.url);
            setReceivedImageUrl(data.url);
            setFormData((prev) => {
                const updated = { ...prev, image: data.url };
                console.log("[Edit] Updated formData.image:", updated.image);
                return updated;
            });

            // Delete old image from Supabase if it exists and is different
            if (oldImageUrl && oldImageUrl !== data.url) {
                console.log("[Edit] Deleting old image:", oldImageUrl);
                try {
                    await fetch("/api/storage/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ url: oldImageUrl }),
                    });
                    console.log("[Edit] Old image deleted successfully");
                } catch (deleteErr) {
                    console.warn(
                        "[Edit] Failed to delete old image:",
                        deleteErr,
                    );
                    // Don't fail the upload if deletion fails
                }
            }
        } catch (err) {
            console.error("Image upload error:", err);
            setImageError(err.message);
        } finally {
            setUploadingImage(false);
        }
    };

    const handleProspectusPDFUpload = async (file) => {
        if (!file) return;

        // Validate file size (50MB cap enforced client-side for Supabase uploads)
        const maxPDFSize = 50 * 1024 * 1024; // 50MB
        if (file.size > maxPDFSize) {
            alert(
                `PDF too large. Maximum size: 50MB. Your file: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
            );
            return;
        }

        console.log("[Edit] Uploading prospectus PDF");
        setUploadingPDF(true);
        const oldPdfUrl = formData?.prospectus?.link; // Keep track of old PDF
        try {
            const form = new FormData();
            form.append("file", file);

            const res = await fetch("/api/upload/pdf", {
                method: "POST",
                body: form,
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err?.message || "PDF upload failed");
            }

            const data = await res.json();
            console.log("[Edit] Prospectus PDF uploaded, URL:", data.url);

            // Update prospectus object with the link (replaces previous if exists)
            setFormData((prev) => ({
                ...prev,
                prospectus: {
                    ...prev.prospectus,
                    link: data.url,
                },
            }));

            // Delete old PDF from Supabase if it exists and is different
            if (oldPdfUrl && oldPdfUrl !== data.url) {
                console.log("[Edit] Deleting old PDF:", oldPdfUrl);
                try {
                    await fetch("/api/storage/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ url: oldPdfUrl }),
                    });
                    console.log("[Edit] Old PDF deleted successfully");
                } catch (deleteErr) {
                    console.warn("[Edit] Failed to delete old PDF:", deleteErr);
                    // Don't fail the upload if deletion fails
                }
            }
        } catch (err) {
            console.error("Prospectus PDF upload error:", err);
            alert(`Failed to upload prospectus PDF: ${err.message}`);
        } finally {
            setUploadingPDF(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        const val =
            type === "checkbox"
                ? checked
                : type === "number"
                  ? Number(value)
                  : value;

        if (name.includes(".")) {
            const [parent, child] = name.split(".");
            setFormData((prev) => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: val,
                },
            }));
        } else {
            setFormData((prev) => ({
                ...prev,
                [name]: val,
            }));
        }
    };

    const addArrayItem = (field) => {
        setFormData((prev) => ({
            ...prev,
            [field]: [...(prev[field] || []), {}],
        }));
    };

    const removeArrayItem = (field, index) => {
        setFormData((prev) => ({
            ...prev,
            [field]: prev[field].filter((_, i) => i !== index),
        }));
    };

    const updateArrayItem = (field, index, itemData) => {
        setFormData((prev) => {
            const arr = [...prev[field]];
            arr[index] = itemData;
            return { ...prev, [field]: arr };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);

        console.log(
            "[Edit] Form submitted with formData.image:",
            formData.image,
        );

        try {
            const res = await fetch(`/api/universities?id=${universityId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Failed to update university");
            }

            console.log("[Edit] University updated successfully");
            router.push("/dashboard/universities");
        } catch (err) {
            console.error("Error updating university:", err);
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.centerState}>
                    <div className={styles.spinner} />
                    <p>Loading university...</p>
                </div>
            </div>
        );
    }

    if (!formData) {
        return (
            <div className={styles.page}>
                <div className={styles.centerState}>
                    <FiAlertCircle size={40} />
                    <h3>University not found</h3>
                    <button
                        type="button"
                        className={styles.cancelButton}
                        style={{ padding: "0 20px" }}
                        onClick={() => router.push("/dashboard/universities")}
                    >
                        <FiArrowLeft />
                        Back to List
                    </button>
                </div>
            </div>
        );
    }

    /* Display-only values for the summary panel */
    const campusCount = (formData.campusesList || []).length;
    const checklist = [
        { label: "Title", ok: Boolean((formData.title || "").trim()) },
        { label: "Subtitle", ok: Boolean((formData.subtitle || "").trim()) },
        { label: "Image", ok: Boolean(receivedImageUrl || formData.image) },
        { label: "Prospectus PDF", ok: Boolean(formData.prospectus?.link) },
    ];

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <button
                    className={styles.backButton}
                    onClick={() => router.push("/dashboard/universities")}
                >
                    <FiArrowLeft />
                    Back
                </button>
                <div className={styles.headerTitle}>
                    <span className={styles.titleIcon}>
                        <FiAward />
                    </span>
                    <div>
                        <h2>Edit University</h2>
                        <p>{formData.subtitle}</p>
                    </div>
                </div>
            </header>

            {error && (
                <div className={styles.errorBanner}>
                    <FiAlertCircle />
                    <span>{error}</span>
                    <button type="button" onClick={() => setError(null)}>
                        <FiX />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className={styles.layout}>
                <div className={styles.main}>
                    {/* Basic Info */}
                    <Card
                        icon={FiInfo}
                        title="Basic Information"
                        desc="Name, image, history and the official website."
                    >
                        <div className={styles.grid2}>
                            <Field label="Title" icon={FiType} required>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    required
                                />
                            </Field>

                            <Field label="Subtitle" icon={FiType} required>
                                <input
                                    type="text"
                                    name="subtitle"
                                    value={formData.subtitle}
                                    onChange={handleInputChange}
                                    required
                                />
                            </Field>

                            <Field
                                label="Official Link"
                                icon={FiGlobe}
                                fullRow
                            >
                                <input
                                    type="url"
                                    name="officialLink"
                                    value={formData.officialLink || ""}
                                    onChange={handleInputChange}
                                    placeholder="https://example.com"
                                />
                            </Field>

                          

                            <div className={`${styles.field} ${styles.fullRow}`}>
                                <span className={styles.label}>Image</span>
                                <label className={styles.dropzone}>
                                    <span className={styles.dropzoneIcon}>
                                        <FiUploadCloud />
                                    </span>
                                    <span className={styles.dropzoneText}>
                                        <strong>
                                            Click to upload a new image
                                        </strong>
                                        <span>
                                            PNG or JPG, up to 5MB. Replaces the
                                            current image.
                                        </span>
                                    </span>
                                    <input
                                        className={styles.fileInput}
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                            handleImageUpload(
                                                e.target.files?.[0],
                                            )
                                        }
                                    />
                                </label>
                                {uploadingImage && (
                                    <span className={styles.uploading}>
                                        <FiLoader className={styles.spin} />
                                        Uploading image...
                                    </span>
                                )}
                                {imageError && (
                                    <p className={styles.errorInline}>
                                        <FiAlertCircle />
                                        {imageError}
                                    </p>
                                )}
                                {(receivedImageUrl || formData.image) && (
                                    <div className={styles.imagePreviewWrapper}>
                                        <img
                                            src={
                                                receivedImageUrl ||
                                                formData.image
                                            }
                                            alt="University"
                                            className={styles.imagePreview}
                                            onError={(e) => {
                                                console.error(
                                                    "[Edit] Image preview error:",
                                                    e,
                                                );
                                                e.target.alt =
                                                    "Failed to load image";
                                            }}
                                        />
                                        <div className={styles.previewMeta}>
                                            <strong>
                                                <FiCheckCircle />
                                                {receivedImageUrl
                                                    ? "New image uploaded"
                                                    : "Current image"}
                                            </strong>
                                            <span>
                                                {receivedImageUrl ||
                                                    formData.image}
                                            </span>
                                            {receivedImageUrl && (
                                                <span>
                                                    It will be saved when you
                                                    save changes.
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Card>

                    {/* Contact Info */}
                    {/* <Card
                        icon={FiPhone}
                        title="Contact Information"
                        desc="How students can reach the university."
                    >
                        <div className={styles.grid2}>
                            <Field label="Address" icon={FiMapPin} fullRow>
                                <input
                                    type="text"
                                    name="contact.address"
                                    value={formData.contact?.address || ""}
                                    onChange={handleInputChange}
                                />
                            </Field>

                            <Field label="Phone" icon={FiPhone}>
                                <input
                                    type="tel"
                                    name="contact.phone"
                                    value={formData.contact?.phone || ""}
                                    onChange={handleInputChange}
                                />
                            </Field>

                            <Field label="Email" icon={FiMail}>
                                <input
                                    type="email"
                                    name="contact.email"
                                    value={formData.contact?.email || ""}
                                    onChange={handleInputChange}
                                />
                            </Field>
                        </div>
                    </Card> */}

                    {/* Stats */}
                    <Card
                        icon={FiBarChart2}
                        title="Statistics"
                        desc="Numbers shown on the university card."
                    >
                        <div className={styles.grid2}>
                            <Field label="Number of Courses" icon={FiBookOpen}>
                                <input
                                    type="number"
                                    name="stats.courses"
                                    value={formData.stats?.courses || 0}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </Field>

                            <Field label="Number of Campuses" icon={FiHome}>
                                <input
                                    type="number"
                                    name="stats.campuses"
                                    value={formData.stats?.campuses || 0}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </Field>
                        </div>
                    </Card>

                    {/* Application Info */}
                    <Card
                        icon={FiCreditCard}
                        title="Application Information"
                        desc="Whether students can apply, and the fee."
                    >
                        <div className={styles.grid2}>
                            <label
                                className={`${styles.switchRow} ${styles.fullRow}`}
                            >
                                <input
                                    className={styles.switchInput}
                                    type="checkbox"
                                    name="isApplicationOpen"
                                    checked={formData.isApplicationOpen || false}
                                    onChange={handleInputChange}
                                />
                                <span className={styles.switchTrack} />
                                <span className={styles.switchText}>
                                    <strong>Applications are Open</strong>
                                    <span>
                                        Turn this on while the university is
                                        accepting applications.
                                    </span>
                                </span>
                            </label>

                            <Field label="Application Fee" icon={FiCreditCard}>
                                <input
                                    type="number"
                                    name="applicationFee"
                                    value={formData.applicationFee || 0}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </Field>
                        </div>
                    </Card>

                    {/* Campuses */}
                    <Card
                        icon={FiMapPin}
                        title="Campuses"
                        desc="Add each campus with its location."
                        action={
                            <button
                                type="button"
                                onClick={() => addArrayItem("campusesList")}
                                className={styles.addItemButton}
                            >
                                <FiPlus />
                                Add Campus
                            </button>
                        }
                    >
                        {campusCount === 0 ? (
                            <div className={styles.emptyList}>
                                <FiHome />
                                No campuses added yet.
                            </div>
                        ) : (
                            <div className={styles.campusList}>
                                {(formData.campusesList || []).map(
                                    (campus, idx) => (
                                        <div
                                            key={idx}
                                            className={styles.campusRow}
                                        >
                                            <span
                                                className={styles.campusIndex}
                                            >
                                                {idx + 1}
                                            </span>

                                            <Field label="Campus Name">
                                                <input
                                                    type="text"
                                                    value={campus.name || ""}
                                                    onChange={(e) =>
                                                        updateArrayItem(
                                                            "campusesList",
                                                            idx,
                                                            {
                                                                ...campus,
                                                                name: e.target
                                                                    .value,
                                                            },
                                                        )
                                                    }
                                                />
                                            </Field>

                                            <Field label="Location">
                                                <input
                                                    type="text"
                                                    value={
                                                        campus.location || ""
                                                    }
                                                    onChange={(e) =>
                                                        updateArrayItem(
                                                            "campusesList",
                                                            idx,
                                                            {
                                                                ...campus,
                                                                location:
                                                                    e.target
                                                                        .value,
                                                            },
                                                        )
                                                    }
                                                />
                                            </Field>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeArrayItem(
                                                        "campusesList",
                                                        idx,
                                                    )
                                                }
                                                className={styles.removeButton}
                                                aria-label="Remove campus"
                                                title="Remove campus"
                                            >
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                    ),
                                )}
                            </div>
                        )}
                    </Card>

                    {/* Prospectus */}
                    <Card
                        icon={FiFileText}
                        title="Prospectus Document"
                        desc="Only one prospectus PDF is kept. A new upload replaces the previous one."
                    >
                        <div className={styles.grid2}>
                            <Field label="Prospectus Name" icon={FiType}>
                                <input
                                    type="text"
                                    value={formData.prospectus?.name || ""}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            prospectus: {
                                                ...prev.prospectus,
                                                name: e.target.value,
                                            },
                                        }))
                                    }
                                    placeholder="e.g., 2025 Prospectus"
                                />
                            </Field>

                            <Field label="Year" icon={FiBarChart2}>
                                <input
                                    type="number"
                                    value={
                                        formData.prospectus?.year ||
                                        new Date().getFullYear()
                                    }
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            prospectus: {
                                                ...prev.prospectus,
                                                year: Number(e.target.value),
                                            },
                                        }))
                                    }
                                    min="2000"
                                    max={new Date().getFullYear()}
                                />
                            </Field>

                            <div className={`${styles.field} ${styles.fullRow}`}>
                                <span className={styles.label}>PDF File</span>
                                <label className={styles.dropzone}>
                                    <span className={styles.dropzoneIcon}>
                                        <FiUploadCloud />
                                    </span>
                                    <span className={styles.dropzoneText}>
                                        <strong>
                                            Click to upload a new PDF
                                        </strong>
                                        <span>
                                            PDF only, up to 50MB. Replaces the
                                            current file.
                                        </span>
                                    </span>
                                    <input
                                        className={styles.fileInput}
                                        type="file"
                                        accept="application/pdf"
                                        onChange={(e) =>
                                            handleProspectusPDFUpload(
                                                e.target.files?.[0],
                                            )
                                        }
                                    />
                                </label>
                                {uploadingPDF && (
                                    <span className={styles.uploading}>
                                        <FiLoader className={styles.spin} />
                                        Uploading PDF...
                                    </span>
                                )}
                                {formData.prospectus?.link && (
                                    <div className={styles.pdfChip}>
                                        <FiFileText />
                                        <div className={styles.pdfChipText}>
                                            <strong>PDF uploaded</strong>
                                            <span>
                                                {formData.prospectus.link}
                                            </span>
                                        </div>
                                        <a
                                            href={formData.prospectus.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            View
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Summary and actions */}
                <aside className={styles.side}>
                    <section className={styles.card}>
                        <div className={styles.summaryHead}>
                            <h3>Summary</h3>
                            <span
                                className={`${styles.statusPill} ${formData.isApplicationOpen ? styles.statusOpen : styles.statusClosed}`}
                            >
                                <span className={styles.statusDot} />
                                {formData.isApplicationOpen
                                    ? "Applications open"
                                    : "Applications closed"}
                            </span>
                        </div>
                        <div className={styles.summaryStats}>
                            <div className={styles.summaryStat}>
                                <strong>{formData.stats?.courses || 0}</strong>
                                <span>Courses</span>
                            </div>
                            <div className={styles.summaryStat}>
                                <strong>{campusCount}</strong>
                                <span>Campuses listed</span>
                            </div>
                        </div>
                        <ul className={styles.checklist}>
                            {checklist.map((item) => (
                                <li
                                    key={item.label}
                                    className={
                                        item.ok
                                            ? styles.checkOk
                                            : styles.checkTodo
                                    }
                                >
                                    {item.ok ? <FiCheckCircle /> : <FiCircle />}
                                    {item.label}
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className={`${styles.card} ${styles.actionsCard}`}>
                        <button
                            type="submit"
                            disabled={saving || uploadingImage || uploadingPDF}
                            className={styles.submitButton}
                        >
                            <FiSave />
                            {saving
                                ? "Saving..."
                                : uploadingImage || uploadingPDF
                                  ? "Uploading..."
                                  : "Save Changes"}
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                router.push("/dashboard/universities")
                            }
                            className={styles.cancelButton}
                        >
                            Cancel
                        </button>
                    </section>
                </aside>
            </form>
        </div>
    );
}