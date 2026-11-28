"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./universityList.module.css";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiBook,
    FiCheckCircle,
    FiEdit2,
    FiHome,
    FiImage,
    FiLayers,
    FiMapPin,
    FiPlus,
    FiRefreshCw,
    FiSearch,
    FiTrash2,
    FiXCircle,
} from "react-icons/fi";

export default function UniversitiesPage() {
    const [universities, setUniversities] = useState([]);
    const [filteredUniversities, setFilteredUniversities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetchUniversities();
    }, []);

    useEffect(() => {
        const lowerSearch = searchTerm.toLowerCase();
        const results = universities.filter((uni) =>
            uni.title?.toLowerCase().includes(lowerSearch),
        );
        setFilteredUniversities(results);
    }, [searchTerm, universities]);

    const fetchUniversities = async () => {
        try {
            setIsRefreshing(true);
            setError(null);
            const res = await fetch("/api/universities");

            if (!res.ok) throw new Error("Failed to fetch universities");

            const data = await res.json();
            setUniversities(data || []);
            setFilteredUniversities(data || []);
        } catch (err) {
            console.error("Failed to fetch universities:", err);
            setError("Failed to load universities. Please try again.");
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this university?"))
            return;

        try {
            setIsDeleting(true);
            const res = await fetch(`/api/universities?id=${id}`, {
                method: "DELETE",
            });

            if (!res.ok) throw new Error("Failed to delete");

            setUniversities((prev) => prev.filter((uni) => uni._id !== id));
            setDeleteId(null);
        } catch (err) {
            console.error("Failed to delete university:", err);
            setError("Failed to delete university");
        } finally {
            setIsDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.loadingState}>
                    <div className={styles.spinner} />
                    <p>Loading universities...</p>
                </div>
            </div>
        );
    }

    /* Display-only counts for the stat cards */
    const openCount = universities.filter(
        (uni) => uni.isApplicationOpen,
    ).length;
    const closedCount = universities.length - openCount;

    return (
        <div className={styles.page}>
            {/* Header */}
            <header className={styles.header}>
                <button
                    className={styles.backButton}
                    onClick={() => router.push("/dashboard")}
                >
                    <FiArrowLeft />
                    <span>Back</span>
                </button>

                <div className={styles.headerTitle}>
                    <span className={styles.titleIcon}>
                        <FiHome />
                    </span>
                    <div>
                        <h2>Manage Universities</h2>
                        <p>
                            View, edit and remove the universities students can
                            apply to.
                        </p>
                    </div>
                </div>

                <div className={styles.headerActions}>
                    <button
                        className={styles.refreshButton}
                        onClick={fetchUniversities}
                        disabled={isRefreshing}
                    >
                        <FiRefreshCw
                            className={isRefreshing ? styles.spin : ""}
                        />
                        Refresh
                    </button>
                    <Link
                        href="/dashboard/universities/add"
                        className={styles.addButton}
                    >
                        <FiPlus />
                        Add University
                    </Link>
                </div>
            </header>

            {error && (
                <div className={styles.errorBanner}>
                    <FiAlertCircle />
                    <span>{error}</span>
                    <button onClick={fetchUniversities}>Retry</button>
                </div>
            )}

            {/* Stats */}
            <div className={styles.stats}>
                <div className={styles.statCard}>
                    <span className={styles.statIcon}>
                        <FiHome />
                    </span>
                    <div>
                        <strong>{universities.length}</strong>
                        <span>Total universities</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={styles.statIcon}>
                        <FiCheckCircle />
                    </span>
                    <div>
                        <strong>{openCount}</strong>
                        <span>Applications open</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <span className={`${styles.statIcon} ${styles.statIconMuted}`}>
                        <FiXCircle />
                    </span>
                    <div>
                        <strong>{closedCount}</strong>
                        <span>Applications closed</span>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                    <FiSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Search universities..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <span className={styles.resultCount}>
                    Showing {filteredUniversities.length} of{" "}
                    {universities.length}
                </span>
            </div>

            {/* Universities Grid */}
            {filteredUniversities.length === 0 ? (
                <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>
                        <FiHome />
                    </span>
                    <h3>No Universities Found</h3>
                    <p>
                        {searchTerm
                            ? "Try a different search term"
                            : "Add your first university"}
                    </p>
                    {!searchTerm && (
                        <Link
                            href="/dashboard/universities/add"
                            className={styles.primaryButton}
                        >
                            <FiPlus /> Add University
                        </Link>
                    )}
                </div>
            ) : (
                <div className={styles.grid}>
                    {filteredUniversities.map((university) => (
                        <div key={university._id} className={styles.card}>
                            <div className={styles.imageWrap}>
                                {university.image ? (
                                    <img
                                        src={university.image}
                                        alt={university.title}
                                    />
                                ) : (
                                    <div className={styles.imagePlaceholder}>
                                        <FiImage />
                                    </div>
                                )}
                                <span
                                    className={`${styles.statusPill} ${university.isApplicationOpen ? styles.pillOpen : styles.pillClosed}`}
                                >
                                    <span className={styles.statusDot} />
                                    {university.isApplicationOpen
                                        ? "Applications open"
                                        : "Applications closed"}
                                </span>
                            </div>

                            <div className={styles.body}>
                                <h3>{university.title}</h3>
                                <p className={styles.subtitle}>
                                    {university.subtitle}
                                </p>

                                {university.contact?.address && (
                                    <div className={styles.address}>
                                        <FiMapPin />
                                        <span>{university.contact.address}</span>
                                    </div>
                                )}

                                <div className={styles.chips}>
                                    {university.stats?.courses > 0 && (
                                        <span className={styles.chip}>
                                            <FiBook />
                                            {university.stats.courses} Courses
                                        </span>
                                    )}
                                    {university.stats?.campuses > 0 && (
                                        <span className={styles.chip}>
                                            <FiLayers />
                                            {university.stats.campuses} Campuses
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className={styles.footer}>
                                <Link
                                    href={`/dashboard/universities/${university._id}/edit`}
                                    className={styles.editButton}
                                    title="Edit university"
                                >
                                    <FiEdit2 />
                                    Edit
                                </Link>
                                <button
                                    className={styles.deleteButton}
                                    onClick={() => handleDelete(university._id)}
                                    disabled={isDeleting}
                                    title="Delete university"
                                    aria-label="Delete university"
                                >
                                    <FiTrash2 />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}