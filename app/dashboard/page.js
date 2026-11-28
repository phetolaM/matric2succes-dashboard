"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";
import {
    FiArrowRight,
    FiBell,
    FiBook,
    FiClipboard,
    FiGrid,
    FiHome,
    FiInbox,
    FiLayers,
    FiLogOut,
    FiSearch,
    FiSettings,
    FiToggleLeft,
    FiUser,
    FiUsers,
} from "react-icons/fi";
import { MdAttachEmail } from "react-icons/md";
import { ImBooks } from "react-icons/im";
import { FaUsersRectangle } from "react-icons/fa6";

export default function AdminDashboard() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState("dashboard");
    const [emailCount, setEmailCount] = useState(0);
    const [adminName, setAdminName] = useState("");

    // Fetch email count on component mount
    useEffect(() => {
        const fetchEmailCount = async () => {
            try {
                const res = await fetch("/api/contact/inbox");
                if (res.ok) {
                    const emails = await res.json();
                    setEmailCount(emails.length || 0);
                }
            } catch (error) {
                console.error("Failed to fetch email count:", error);
            }
        };
        fetchEmailCount();
    }, []);

    // fetch the current loged in admin
    useEffect(() => {
        const fetchCurrentAdmin = async () => {
            try {
                const res = await fetch("/api/admins/me");
                if (res.ok) {
                    const data = await res.json();
                    setAdminName(data.adminName || "");
                }
            } catch (error) {
                console.error("Failed to fetch current admin:", error);
            }
        };
        fetchCurrentAdmin();
    }, []);

    const handleTabClick = (tab, route) => {
        setActiveTab(tab);
        if (route) {
            router.push(route);
        }
    };

    const handleLogout = async () => {
        try {
            // Call logout API to clear session
            await fetch("/api/logout", {
                method: "POST",
            });

            // Clear local storage
            localStorage.removeItem("adminAuthenticated");

            // Redirect to login
            router.push("/login");
        } catch (error) {
            console.error("Logout failed:", error);
            // Still redirect even if API call fails
            localStorage.removeItem("adminAuthenticated");
            router.push("/login");
        }
    };

    const dashboardCards = [
        {
            id: "admin-users",
            title: "Admin Users",
            description: "Manage all admin accounts",
            icon: FiSettings,
            route: "/dashboard/admin-users",
        },
        {
            id: "university-collection",
            title: "Course Collections",
            description: "Manage course collection",
            icon: ImBooks,
            route: "/admin/course-collection",
        },
        {
            id: "course-finder",
            title: "Course Finder",
            description: "Search courses by university requirements",
            icon: FiSearch,
            route: "/dashboard/course-finder",
        },
        {
            id: "aps-visibility",
            title: "APS Visibility",
            description: "Toggle universities for APS",
            icon: FiToggleLeft,
            route: "/admin/aps-visibility",
        },
        {
            id: "subjects",
            title: "Manage Subjects",
            description: "Edit course subjects",
            icon: FiBook,
            route: "/dashboard/subjects",
        },
        {
            id: "universities",
            title: "Manage Universities",
            description: "View and edit all institutions",
            icon: FiHome,
            route: "/dashboard/universities",
        },
        {
            id: "newsletter",
            title: "Send Newsletter",
            description: "Broadcast news to subscribers",
            icon: FiBell,
            route: "/admin/newsletter",
        },
        {
            id: "user-list-details",
            title: "User List Details",
            description: "Manage all website users",
            icon: FaUsersRectangle,
            route: "/dashboard/user-list-details",
        },
        {
            id: "users",
            title: "Newsletter Subscribers",
            description: "Manage newsletter subscriptions",
            icon: FiUsers,
            route: "/dashboard/user-management",
        },
        {
            id: "email-inbox",
            title: "Email Inbox",
            description: "View and manage emails",
            icon: MdAttachEmail,
            route: "/dashboard/email-inbox",
            badge: emailCount,
        },
        {
            id: "application-assistance",
            title: "Application Assistance",
            description: "Manage paid client applications",
            icon: FiClipboard,
            route: "/dashboard/application-assistance",
        },
    ];

    /* Design only: cards are grouped by purpose, each group has its own tone */
    const cardsById = Object.fromEntries(
        dashboardCards.map((card) => [card.id, card]),
    );
    const groups = [
        {
            title: "Courses & Universities",
            description: "The content students browse on the website.",
            tone: styles.toneGreen,
            ids: [
                "universities",
                "university-collection",
                "course-finder",
                "aps-visibility",
                "subjects",
            ],
        },
        {
            title: "Students & Clients",
            description: "Paid applications and everyone using the site.",
            tone: styles.toneBlue,
            ids: ["application-assistance", "user-list-details",],
        },
        {
            title: "Communication",
            description: "Messages in and news going out.",
            tone: styles.toneAmber,
            ids: ["email-inbox", "newsletter",  "users"],
        },
        {
            title: "Administration",
            description: "Who can sign in to this dashboard.",
            tone: styles.toneSlate,
            ids: ["admin-users"],
        },
    ];

    return (
        <div className={styles.page}>
            {/* Header */}
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <div className={styles.brand}>
                        <span className={styles.brandMark}>
                            <FiGrid />
                        </span>
                        <div className={styles.brandText}>
                            <h1>MyMatric2Success</h1>
                            <span>Admin Dashboard</span>
                        </div>
                    </div>

                    <div className={styles.headerRight}>
                        <span className={styles.adminChip}>
                            <span className={styles.adminAvatar}>
                                <FiUser />
                            </span>
                            Admin
                        </span>
                        <button
                            className={styles.logoutButton}
                            onClick={handleLogout}
                        >
                            <FiLogOut className={styles.logoutIcon} />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className={styles.main}>
                {/* Hero */}
                <section className={styles.hero}>
                    <div className={styles.heroText}>
                        <span className={styles.heroEyebrow}>
                            Admin Dashboard
                        </span>
                        <h2>Welcome Back, {adminName}</h2>
                        {/* <p>
                            Manage your platform efficiently from one central
                            location.
                        </p> */}
                        {/* <div className={styles.heroButtons}>
                            <button
                                className={styles.heroPrimary}
                                onClick={() =>
                                    handleTabClick(
                                        "application-assistance",
                                        "/dashboard/application-assistance",
                                    )
                                }
                            >
                                <FiClipboard />
                                Application Assistance
                            </button>
                            <button
                                className={styles.heroGhost}
                                onClick={() =>
                                    handleTabClick(
                                        "email-inbox",
                                        "/dashboard/email-inbox",
                                    )
                                }
                            >
                                <FiInbox />
                                Email Inbox
                                {emailCount > 0 && (
                                    <span className={styles.heroCount}>
                                        {emailCount}
                                    </span>
                                )}
                            </button>
                        </div> */}
                    </div>

                    <div className={styles.heroStats}>
                        <div className={styles.heroStat}>
                            <FiInbox />
                            <strong>{emailCount}</strong>
                            <span>Emails in inbox</span>
                        </div>
                        <div className={styles.heroStat}>
                            <FiLayers />
                            <strong>{dashboardCards.length}</strong>
                            <span>Admin sections</span>
                        </div>
                    </div>
                </section>

                {/* Grouped cards */}
                <div className={styles.groups}>
                    {groups.map((group) => (
                        <section key={group.title} className={group.tone}>
                            <div className={styles.groupHead}>
                                <h3>{group.title}</h3>
                                {/* <p>{group.description}</p> */}
                                {/* <span className={styles.groupCount}>
                                    {group.ids.length}{" "}
                                    {group.ids.length === 1
                                        ? "section"
                                        : "sections"}
                                </span> */}
                            </div>

                            <div className={styles.cards}>
                                {group.ids.map((id) => {
                                    const card = cardsById[id];
                                    const IconComponent = card.icon;
                                    return (
                                        <div
                                            key={card.id}
                                            className={`${styles.card} ${
                                                activeTab === card.id
                                                    ? styles.cardActive
                                                    : ""
                                            }`}
                                            role="button"
                                            tabIndex={0}
                                            onClick={() =>
                                                handleTabClick(
                                                    card.id,
                                                    card.route,
                                                )
                                            }
                                            onKeyDown={(event) => {
                                                if (
                                                    event.key === "Enter" ||
                                                    event.key === " "
                                                ) {
                                                    event.preventDefault();
                                                    handleTabClick(
                                                        card.id,
                                                        card.route,
                                                    );
                                                }
                                            }}
                                        >
                                            <div className={styles.cardIcon}>
                                                <IconComponent />
                                                {card.badge !== undefined &&
                                                    card.badge > 0 && (
                                                        <span
                                                            className={
                                                                styles.badge
                                                            }
                                                        >
                                                            {card.badge}
                                                        </span>
                                                    )}
                                            </div>
                                            <div className={styles.cardText}>
                                                <h4
                                                    className={styles.cardTitle}
                                                >
                                                    {card.title}
                                                </h4>
                                                <p
                                                    className={
                                                        styles.cardDescription
                                                    }
                                                >
                                                    {card.description}
                                                </p>
                                            </div>
                                            <span className={styles.cardArrow}>
                                                <FiArrowRight />
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>
            </main>
        </div>
    );
}
