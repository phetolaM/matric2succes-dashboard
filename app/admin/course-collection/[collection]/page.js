"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FaUniversity } from "react-icons/fa";
import {
    FiAlertCircle,
    FiArrowLeft,
    FiBook,
    FiEdit,
    FiHome,
    FiPlus,
    FiRefreshCw,
    FiSearch,
    FiX,
} from "react-icons/fi";
import styles from "./page.module.css";

// Universities that have dedicated forms
const UNIVERSITIES_WITH_FORMS = [
    "uj",
    "wsu",
    "unisa",
    "nmu",
    "ufs",
    "up",
    "mut",
    "smu",
    "tut",
    "ukzn",
    "unizulu",
    "cput",
    "dut",
    "nwu",
    "ru",
];

const getUniversityDisplayName = (collectionName) => {
    const map = {
        cput: "Cape Peninsula University of Technology",
        cut: "Central University of Technology",
        dut: "Durban University of Technology",
        mut: "Mangosuthu University of Technology",
        nwu: "North-West University",
        nmu: "Nelson Mandela University",
        smu: "Sefako Makgatho Health Sciences University",
        spu: "Sol Plaatje University",
        su: "Stellenbosch University",
        ru: "Rhodes University",
        tut: "Tshwane University of Technology",
        uj: "University of Johannesburg",
        up: "University of Pretoria",
        uwc: "University of the Western Cape",
        uct: "University of Cape Town",
        ufh: "University of Fort Hare",
        ufs: "University of the Free State",
        ukzn: "University of KwaZulu-Natal",
        ul: "University of Limpopo",
        unisa: "University of South Africa",
        univen: "University of Venda",
        unizulu: "University of Zululand",
        ump: "University of Mpumalanga",
        vut: "Vaal University of Technology",
        wits: "University of the Witwatersrand",
        wsu: "Walter Sisulu University",
    };

    return map[collectionName] || collectionName?.toUpperCase() || "";
};

const getCampusName = (campus) => {
    if (typeof campus === "string") return campus;
    if (!campus || typeof campus !== "object") return "";
    return campus.name || campus.campusName || campus.title || "";
};

const SORT_OPTIONS = [
    { value: "az", label: "Name A → Z" },
    { value: "za", label: "Name Z → A" },
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
];

const FACULTY_FILTER_OPTIONS = [
    { value: "all", label: "All courses" },
    { value: "with", label: "With faculty" },
    { value: "without", label: "Without faculty" },
];

// Timestamp used for "newest/oldest". Prefer createdAt, fall back to ObjectId time.
const getCourseTimestamp = (course) => {
    if (course?.createdAt) {
        const t = new Date(course.createdAt).getTime();
        if (!Number.isNaN(t)) return t;
    }
    if (course?._id && typeof course._id === "string" && course._id.length === 24) {
        // MongoDB ObjectId embeds the creation time in the first 4 bytes
        const seconds = parseInt(course._id.slice(0, 8), 16);
        if (!Number.isNaN(seconds)) return seconds * 1000;
    }
    return 0;
};

export default function CourseCollectionDetailPage() {
    const router = useRouter();
    const params = useParams();
    const collection = params?.collection?.toString() || "";

    const [courses, setCourses] = useState([]);
    const [filteredCourses, setFilteredCourses] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState("az");
    // const [sortBy, setSortBy] = useState("oldest");
    const [facultyFilter, setFacultyFilter] = useState("all");
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [showNoFormAlert, setShowNoFormAlert] = useState(false);

    const hasForm = UNIVERSITIES_WITH_FORMS.includes(collection.toLowerCase());

    const title = useMemo(
        () => getUniversityDisplayName(collection),
        [collection],
    );

    const filtersActive = sortBy !== "az" || facultyFilter !== "all";

    useEffect(() => {
        if (collection) {
            fetchCourses();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [collection]);

    useEffect(() => {
        const term = searchTerm.trim().toLowerCase();

        let result = courses.filter((course) => {
            const name = course.courseName?.toLowerCase() || "";
            const code = course.courseCode?.toLowerCase() || "";
            const major = Array.isArray(course.majoring)
                ? course.majoring.join(" ").toLowerCase()
                : course.majoring?.toLowerCase() || "";
            return (
                name.includes(term) ||
                code.includes(term) ||
                major.includes(term)
            );
        });

        // Faculty filter
        if (facultyFilter === "with") {
            result = result.filter(
                (c) => c.faculty && String(c.faculty).trim() !== "",
            );
        } else if (facultyFilter === "without") {
            result = result.filter(
                (c) => !c.faculty || String(c.faculty).trim() === "",
            );
        }

        // Sort
        const sorted = [...result];
        switch (sortBy) {
             case "za":
                sorted.sort((a, b) =>
                    (b.courseName || "").localeCompare(a.courseName || ""),
                );
                break;
            case "newest":
                sorted.sort(
                    (a, b) => getCourseTimestamp(b) - getCourseTimestamp(a),
                );
                break;
            case "oldest":
                sorted.sort(
                    (a, b) => getCourseTimestamp(a) - getCourseTimestamp(b),
                );
                break;
            case "az":
                sorted.sort((a, b) =>
                    (a.courseName || "").localeCompare(b.courseName || ""),
                );
                break;
           
            default:
                break;
        }

        setFilteredCourses(sorted);
    }, [searchTerm, courses, sortBy, facultyFilter]);

    const fetchCourses = async () => {
        try {
            setIsRefreshing(true);
            setError("");
            const res = await fetch(`/api/course-collections/${collection}`, {
                cache: "no-store",
            });

            if (!res.ok) throw new Error("Failed to fetch courses");

            const data = await res.json();
            setCourses(data || []);
            setFilteredCourses(data || []);
        } catch (err) {
            console.error("Failed to fetch courses:", err);
            setError(err?.message || "Unable to load courses right now.");
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    const handleRetry = () => {
        setSearchTerm("");
        setSortBy("az");
        setFacultyFilter("all");
        fetchCourses();
    };

    const handleClearFilters = () => {
        setSortBy("az");
        setFacultyFilter("all");
    };

    const handleAddCourse = () => {
        if (!hasForm) {
            setShowNoFormAlert(true);
            return;
        }
        router.push(`/admin/university-forms/${collection}/add`);
    };

    const handleEditCourse = (courseId) => {
        if (!hasForm) {
            setShowNoFormAlert(true);
            return;
        }
        router.push(`/admin/university-forms/${collection}/edit?id=${courseId}`);
    };

    const renderGrid = () => {
        if (isLoading) {
            return (
                <div className={styles.grid}>
                    {Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className={styles.cardSkeleton} />
                    ))}
                </div>
            );
        }

        if (filteredCourses.length === 0) {
            return (
                <div className={styles.emptyState}>
                    <p>No courses match your search or filters.</p>
                </div>
            );
        }

        return (
            <div className={styles.grid}>
                {filteredCourses.map((course) => (
                    <article
                        key={course._id || course.courseCode || course.courseName}
                        className={styles.card}
                        onClick={() => handleEditCourse(course._id)}
                        style={{ cursor: "pointer" }}
                    >
                        <div className={styles.cardHeader}>
                            <div className={styles.iconWrap}>
                                <FiBook />
                            </div>
                            <div className={styles.cardHeaderContent}>
                                <p className={styles.cardLabel}>{collection}</p>
                                <h3 className={styles.cardTitle}>
                                    {course.courseName || "Untitled course"}
                                </h3>
                            </div>
                            <button
                                className={styles.editButton}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditCourse(course._id);
                                }}
                                type="button"
                                aria-label="Edit course"
                            >
                                <FiEdit />
                            </button>
                        </div>

                        <div className={styles.metaRow}>
                            {course.duration && (
                                <span className={styles.chip}>
                                    Duration: {course.duration}
                                </span>
                            )}
                            {course.methodOfStudy && (
                                <span className={styles.chip}>
                                    Mode: {course.methodOfStudy}
                                </span>
                            )}
                        </div>

                        {(course.apsRequirement ||
                            course.apsRequirementMathematics ||
                            course.apsRequirementMathLit ||
                            course.apsRequirementTechnicalMath) && (
                            <div className={styles.apsRow}>
                                <span className={styles.apsBadge}>APS</span>
                                {course.apsRequirement && (
                                    <span>Overall: {course.apsRequirement}</span>
                                )}
                                {course.apsRequirementMathematics && (
                                    <span>
                                        Math: {course.apsRequirementMathematics}
                                    </span>
                                )}
                                {course.apsRequirementMathLit && (
                                    <span>
                                        Math Lit: {course.apsRequirementMathLit}
                                    </span>
                                )}
                                {course.apsRequirementTechnicalMath && (
                                    <span>
                                        Technical Math:{" "}
                                        {course.apsRequirementTechnicalMath}
                                    </span>
                                )}
                            </div>
                        )}

                        {course.faculty && (
                            <p className={styles.subtext}>
                                Faculty: {course.faculty}
                            </p>
                        )}

                        {Array.isArray(course.campuses) &&
                            course.campuses
                                .map(getCampusName)
                                .filter(Boolean).length > 0 && (
                                <div className={styles.campusRow}>
                                    <FiHome />
                                    <span>
                                        Campus:{" "}
                                        {course.campuses
                                            .map(getCampusName)
                                            .filter(Boolean)
                                            .join(", ")}
                                    </span>
                                </div>
                            )}
                    </article>
                ))}
            </div>
        );
    };

    return (
        <div className={styles.container}>
            <div className={styles.inner}>
                <header className={styles.header}>
                    <button
                        className={styles.backButton}
                        onClick={() => router.push("/admin/course-collection")}
                        type="button"
                    >
                        <FiArrowLeft />
                        <span>Back to collections</span>
                    </button>

                    <div className={styles.titleBlock}>
                        <div className={styles.titleIcon}>
                            <FaUniversity />
                        </div>
                        <div>
                            <p className={styles.titleLabel}>{collection}</p>
                            <h1 className={styles.title}>{title}</h1>
                        </div>
                    </div>

                    <button
                        className={styles.refreshButton}
                        onClick={fetchCourses}
                        disabled={isRefreshing}
                        type="button"
                    >
                        <FiRefreshCw
                            className={isRefreshing ? styles.spin : undefined}
                        />
                        <span>{isRefreshing ? "Refreshing" : "Refresh"}</span>
                    </button>
                    <button
                        className={styles.addButton}
                        onClick={handleAddCourse}
                        type="button"
                    >
                        <FiPlus />
                        <span>Add Course</span>
                    </button>
                </header>

                <div className={styles.statsBar}>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Total Courses</span>
                        <span className={styles.statValue}>
                            {courses.length}
                        </span>
                    </div>
                    {searchTerm && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>
                                Showing Results
                            </span>
                            <span className={styles.statValue}>
                                {filteredCourses.length}
                            </span>
                        </div>
                    )}
                </div>

                {showNoFormAlert && (
                    <div className={styles.alertCard}>
                        <div className={styles.alertIconWrap}>
                            <FiAlertCircle />
                        </div>
                        <div className={styles.alertContent}>
                            <h3>Course Form Not Found</h3>
                            <p>
                                No course form is available for {title}. Please
                                contact support to add form support for this
                                university.
                            </p>
                        </div>
                        <button
                            className={styles.dismissButton}
                            onClick={() => setShowNoFormAlert(false)}
                            type="button"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {error && (
                    <div className={styles.errorCard}>
                        <div className={styles.errorIconWrap}>
                            <FiAlertCircle />
                        </div>
                        <div className={styles.errorContent}>
                            <h3>Something went wrong</h3>
                            <p>{error}</p>
                        </div>
                        <button
                            className={styles.retryButton}
                            onClick={handleRetry}
                            type="button"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                <div className={styles.searchBar}>
                    <FiSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Search courses (name, code, major)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className={styles.filterBar}>
                    <div className={styles.filterGroup}>
                        <label
                            className={styles.filterLabel}
                            htmlFor="sortFilter"
                        >
                            Sort
                        </label>
                        <select
                            id="sortFilter"
                            className={styles.filterSelect}
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            {SORT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.filterGroup}>
                        <label
                            className={styles.filterLabel}
                            htmlFor="facultyFilter"
                        >
                            Faculty
                        </label>
                        <select
                            id="facultyFilter"
                            className={styles.filterSelect}
                            value={facultyFilter}
                            onChange={(e) => setFacultyFilter(e.target.value)}
                        >
                            {FACULTY_FILTER_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {filtersActive && (
                        <button
                            type="button"
                            className={styles.clearFilterBtn}
                            onClick={handleClearFilters}
                        >
                            <FiX /> Clear
                        </button>
                    )}
                </div>

                {renderGrid()}
            </div>
        </div>
    );
}