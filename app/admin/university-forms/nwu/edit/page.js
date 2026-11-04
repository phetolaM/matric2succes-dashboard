"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { FiArrowLeft, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import styles from "../../shared.module.css";
import formStyles from "../NWUForm.module.css";

const UNIVERSITY_CODE = "nwu";

const durationOptions = [
    "6 months",
    "1 year",
    "2 years",
    "3 years",
    "4 years",
    "5 years",
    "6 years",
    "7 years",
    "8 years",
];

const methodOptions = [
    "Full-time",
    "Part-time",
    "Distance",
    "Online",
    "Hybrid",
];

const levelOptions = ["Higher Certificate", "Diploma", "Bachelors Degree"];

const facultyOptions = [
   "Faculty of Theology",
    "Faculty of Natural and Agricultural Sciences",
    "Faculty of Law",
    "Faculty of  Humanities",
    "Faculty of  Health Sciences",
    "Faculty of Engineering",
    "Faculty of Education",
    "Faculty of Economic and Management Sciences",
];

const campusOptions = ["Mahikeng", "Potchefstroom", "Vanderbijlpark"];

const languageOperatorOptions = ["both", "either"];

const emptyGroupItem = () => ({ subjectId: "", percentage: "" });

function EditCourseDUTContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const courseId = searchParams.get("id");

    const [course, setCourse] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isLoadingCourse, setIsLoadingCourse] = useState(true);
    const [error, setError] = useState("");
    const [subjects, setSubjects] = useState([]);
    const [languageSubjects, setLanguageSubjects] = useState([]);
    const [careerChoiceDraft, setCareerChoiceDraft] = useState("");
    const [noteDraft, setNoteDraft] = useState("");
    const [majorDraft, setMajorDraft] = useState("");

    const [formData, setFormData] = useState({
        courseName: "",
        majoring: [],
        campuses: [],
        faculty: "",
        qualificationLevel: "",
        duration: "",
        methodOfStudy: "Full-time",
        apsRequirement: "",
        careerChoices: [],
        languageRequirements: [],
        languageRequirementRules: [],
        subjectRequirements: [],
        subjectRequirementGroups: [],
        notes: [],

    });

    const [errors, setErrors] = useState({});

    useEffect(() => {
        const fetchSubjects = async () => {
            try {
                const res = await fetch("/api/subjects");
                if (!res.ok) throw new Error("Failed to fetch subjects");
                const data = await res.json();
                const sorted = (data || []).sort((a, b) =>
                    a.name.localeCompare(b.name),
                );
                setSubjects(sorted);
                setLanguageSubjects(
                    sorted.filter((s) => s.isLanguage === true),
                );
            } catch (err) {
                console.error("Failed to fetch subjects:", err);
            }
        };
        fetchSubjects();
    }, []);

    useEffect(() => {
        if (courseId) {
            fetchCourse();
        }
    }, [courseId]);

    useEffect(() => {
        if (course) {
            setFormData({
                courseName: course.courseName || "",
                majoring: Array.isArray(course.majoring)
                    ? course.majoring
                    : course.majoring
                      ? [course.majoring]
                      : [],
                campuses: Array.isArray(course.campuses)
                    ? course.campuses
                    : [],
                faculty: course.faculty || "",
                qualificationLevel:
                    course.qualificationLevel || course.level || "",
                apsRequirement: course.apsRequirement || course.aps || "",

                notes: Array.isArray(course.notes)
                    ? course.notes
                    : course.notes
                      ? [course.notes]
                      : [],

             
                duration: course.duration || "",
                methodOfStudy: course.methodOfStudy || "Full-time",
                careerChoices: Array.isArray(course.careerChoices)
                    ? course.careerChoices
                    : [],
                languageRequirements: course.languageRequirements || [],
                languageRequirementRules:
                    course.languageRequirementRules || [],
                subjectRequirements: course.subjectRequirements || [],
                subjectRequirementGroups: course.subjectRequirementGroups || [],
            });
        }
    }, [course]);

    const fetchCourse = async () => {
        try {
            setIsLoadingCourse(true);
            const res = await fetch(
                `/api/course-collections/${UNIVERSITY_CODE}?courseId=${courseId}`,
            );
            if (!res.ok) throw new Error("Course not found");
            const data = await res.json();
            setCourse(data);
        } catch (err) {
            console.error("Failed to fetch course:", err);
            setError(err?.message || "Failed to load course");
        } finally {
            setIsLoadingCourse(false);
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: null }));
        }
    };

    const addMajor = (value) => {
        const major = value.trim();
        if (!major) return;
        setFormData((prev) => ({
            ...prev,
            majoring: [...prev.majoring, major],
        }));
        setMajorDraft("");
    };

    const removeMajor = (index) => {
        setFormData((prev) => ({
            ...prev,
            majoring: prev.majoring.filter((_, i) => i !== index),
        }));
    };

    const updateCampus = (campusName, key, value) => {
        setFormData((prev) => ({
            ...prev,
            campuses: prev.campuses.map((campus) =>
                campus.name === campusName
                    ? { ...campus, [key]: value }
                    : campus,
            ),
        }));
    };

    const toggleCampusLanguage = (campusName, languageId) => {
        setFormData((prev) => ({
            ...prev,
            campuses: prev.campuses.map((campus) => {
                if (campus.name !== campusName) return campus;
                const currentLanguages = campus.languages || [];
                const languageValues = currentLanguages.map(
                    (value) =>
                        languageSubjects.find(
                            (subject) =>
                                subject._id === value || subject.name === value,
                        )?._id || value,
                );
                const languages = languageValues.includes(languageId)
                    ? languageValues.filter((id) => id !== languageId)
                    : [...languageValues, languageId];
                return { ...campus, languages };
            }),
        }));
    };

    const toggleCampus = (campusName) => {
        setFormData((prev) => {
            const exists = prev.campuses.some(
                (campus) => campus.name === campusName,
            );
            return {
                ...prev,
                campuses: exists
                    ? prev.campuses.filter(
                          (campus) => campus.name !== campusName,
                      )
                    : [
                          ...prev.campuses,
                          {
                              name: campusName,
                              languages: languageSubjects[0]
                                  ? [languageSubjects[0]._id]
                                  : [],
                              minLanguagePercentage: "",
                          },
                      ],
            };
        });
    };


    const addLanguageRequirement = () => {
        setFormData((prev) => ({
            ...prev,
            languageRequirements: [
                ...prev.languageRequirements,
                {
                    subjectId: "",
                    homeLanguagePercentage: "",
                    additionalLanguagePercentage: "",
                },
            ],
        }));
    };

    const updateLanguageRequirement = (index, key, value) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirements: prev.languageRequirements.map((item, i) =>
                i === index ? { ...item, [key]: value } : item,
            ),
        }));
    };

    const removeLanguageRequirement = (index) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirements: prev.languageRequirements.filter(
                (_, i) => i !== index,
            ),
        }));
    };

    const getAvailableLanguageSubjects = (currentIdx) => {
        const selectedIds = formData.languageRequirements
            .map((req, idx) => (idx !== currentIdx ? req.subjectId : null))
            .filter(Boolean);
        return languageSubjects.filter((s) => !selectedIds.includes(s._id));
    };

    // Career Choices
    const addCareerChoice = () => {
        const trimmed = careerChoiceDraft.trim();
        if (!trimmed) return;
        setFormData((prev) => ({
            ...prev,
            careerChoices: [...prev.careerChoices, trimmed],
        }));
        setCareerChoiceDraft("");
    };

    const removeCareerChoice = (index) => {
        setFormData((prev) => ({
            ...prev,
            careerChoices: prev.careerChoices.filter((_, i) => i !== index),
        }));
    };

    // Subject Requirements
    const addSubjectRequirement = () => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirements: [
                ...prev.subjectRequirements,
                emptyGroupItem(),
            ],
        }));
    };

    const updateSubjectRequirement = (index, key, value) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirements: prev.subjectRequirements.map((item, i) =>
                i === index ? { ...item, [key]: value } : item,
            ),
        }));
    };

    const removeSubjectRequirement = (index) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirements: prev.subjectRequirements.filter(
                (_, i) => i !== index,
            ),
        }));
    };

    const getAvailableSubjectsForAND = (currentIdx) => {
        const selectedInAND = formData.subjectRequirements
            .map((req, idx) => (idx !== currentIdx ? req.subjectId : null))
            .filter(Boolean);

        const selectedInOR = formData.subjectRequirementGroups
            .flat()
            .map((item) => item.subjectId)
            .filter(Boolean);

        const allSelected = [...selectedInAND, ...selectedInOR];
        return subjects.filter((s) => !allSelected.includes(s._id));
    };

    // Subject Requirement Groups
    const addGroup = () => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirementGroups: [
                ...prev.subjectRequirementGroups,
                [emptyGroupItem()],
            ],
        }));
    };

    const addGroupItem = (groupIdx) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirementGroups: prev.subjectRequirementGroups.map(
                (group, i) =>
                    i === groupIdx ? [...group, emptyGroupItem()] : group,
            ),
        }));
    };

    const updateGroupItem = (groupIdx, itemIdx, key, value) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirementGroups: prev.subjectRequirementGroups.map(
                (group, i) =>
                    i === groupIdx
                        ? group.map((item, j) =>
                              j === itemIdx ? { ...item, [key]: value } : item,
                          )
                        : group,
            ),
        }));
    };

    const removeGroupItem = (groupIdx, itemIdx) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirementGroups: prev.subjectRequirementGroups.map(
                (group, i) =>
                    i === groupIdx
                        ? group.filter((_, j) => j !== itemIdx)
                        : group,
            ),
        }));
    };

    const removeGroup = (groupIdx) => {
        setFormData((prev) => ({
            ...prev,
            subjectRequirementGroups: prev.subjectRequirementGroups.filter(
                (_, i) => i !== groupIdx,
            ),
        }));
    };

    const getAvailableSubjectsForGroup = (groupIdx, itemIdx) => {
        const selectedInAND = formData.subjectRequirements
            .map((req) => req.subjectId)
            .filter(Boolean);

        const selectedInCurrentGroup =
            formData.subjectRequirementGroups[groupIdx]
                ?.map((item, idx) => (idx !== itemIdx ? item.subjectId : null))
                .filter(Boolean) || [];

        const allSelected = [...selectedInAND, ...selectedInCurrentGroup];
        return subjects.filter((s) => !allSelected.includes(s._id));
    };

   

 

    const validate = () => {
        const newErrors = {};
        if (!formData.courseName?.trim()) {
            newErrors.courseName = "Course name is required";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        if (!courseId) {
            setError("Course ID is missing. Please reload the page.");
            return;
        }

        try {
            setIsLoading(true);
            setError("");

            const normInt = (v) =>
                v === "" || v === null || v === undefined
                    ? undefined
                    : Number(v);

            const cleanData = {
                notes: formData.notes.filter((n) => n.trim()),
                majoring: formData.majoring.filter((major) => major.trim()),
                campuses: formData.campuses
                    .filter((campus) => campus.name)
                    .map((campus) => ({
                        name: campus.name,
                        languages: (campus.languages || []).map(
                            (value) =>
                                languageSubjects.find(
                                    (subject) =>
                                        subject._id === value ||
                                        subject.name === value,
                                )?._id || value,
                        ),
                        minLanguagePercentage: normInt(
                            campus.minLanguagePercentage,
                        ),
                    })),
                apsRequirement: normInt(formData.apsRequirement),
                courseName: formData.courseName,
              
                faculty: formData.faculty,
                qualificationLevel: formData.qualificationLevel,
                duration: formData.duration,
                methodOfStudy: formData.methodOfStudy,
                careerChoices: formData.careerChoices.filter((c) => c.trim()),
                languageRequirementOperator:
                    formData.languageRequirementOperator,
                languageRequirements: formData.languageRequirements
                    .filter((r) => r.subjectId)
                    .map((r) => ({
                        subjectId: r.subjectId,
                        homeLanguagePercentage: r.homeLanguagePercentage
                            ? Number(r.homeLanguagePercentage)
                            : undefined,
                        additionalLanguagePercentage:
                            r.additionalLanguagePercentage
                                ? Number(r.additionalLanguagePercentage)
                                : undefined,
                    })),
                languageRequirementRules: formData.languageRequirementRules
                    .map((rule) => ({
                    operator: rule.operator,
                    conditions: rule.conditions
                        .filter(
                            (condition) =>
                                condition.subjectId &&
                                condition.percentage !== "",
                        )
                        .map((condition) => ({
                            subjectId: condition.subjectId,
                            role: condition.role,
                            percentage: normInt(condition.percentage),
                        })),
                    }))
                    .filter((rule) => rule.conditions.length > 0),
                subjectRequirements: formData.subjectRequirements
                    .filter((r) => r.subjectId && r.percentage)
                    .map((r) => ({
                        subjectId: r.subjectId,
                        percentage: Number(r.percentage),
                    })),
                subjectRequirementGroups: formData.subjectRequirementGroups.map(
                    (group) =>
                        group
                            .filter((item) => item.subjectId && item.percentage)
                            .map((item) => ({
                                subjectId: item.subjectId,
                                percentage: Number(item.percentage),
                            })),
                ),
            };

            const res = await fetch(
                `/api/course-collections/${UNIVERSITY_CODE}/${courseId}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(cleanData),
                },
            );

            if (!res.ok) {
                const apiError = await res.json().catch(() => ({}));
                throw new Error(
                    apiError?.message ||
                        `API Error: ${res.status} ${res.statusText}`,
                );
            }
            router.push(`/admin/course-collection/${UNIVERSITY_CODE}`);
        } catch (err) {
            console.error("Failed:", err);
            setError(err?.message || "Failed to update course");
            setIsLoading(false);
        }
    };

    const handleDeleteCourse = async () => {
        if (!courseId) {
            setError("Course ID is missing. Please reload the page.");
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete this course? This action cannot be undone.",
        );
        if (!confirmed) return;

        try {
            setIsDeleting(true);
            setError("");

            const res = await fetch(
                `/api/course-collections/${UNIVERSITY_CODE}/${courseId}`,
                { method: "DELETE" },
            );

            if (!res.ok) {
                const apiError = await res.json().catch(() => ({}));
                throw new Error(
                    apiError?.message ||
                        `API Error: ${res.status} ${res.statusText}`,
                );
            }

            router.push(`/admin/course-collection/${UNIVERSITY_CODE}`);
        } catch (err) {
            console.error("Failed to delete course:", err);
            setError(err?.message || "Failed to delete course");
            setIsDeleting(false);
        }
    };

    if (isLoadingCourse) {
        return (
            <div className={styles.container}>
                <p>Loading course...</p>
            </div>
        );
    }

    if (!course) {
        return (
            <div className={styles.container}>
                <p className={styles.error}>{error || "Course not found"}</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <button
                    className={styles.backButton}
                    onClick={() => router.back()}
                    type="button"
                >
                    <FiArrowLeft />
                    Back
                </button>
                <div>
                    <p className={styles.label}>Edit Course</p>
                    <h1 className={styles.title}>
                       North West University
                    </h1>
                </div>
            </header>

            {error && (
                <div className={styles.errorCard}>
                    <p>{error}</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className={formStyles.form}>
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Basic Information
                    </h2>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>
                            Course Name{" "}
                            <span className={formStyles.required}>*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.courseName}
                            onChange={(e) =>
                                handleChange("courseName", e.target.value)
                            }
                            className={`${formStyles.input} ${
                                errors.courseName ? formStyles.inputError : ""
                            }`}
                            disabled={isLoading}
                        />
                        {errors.courseName && (
                            <p className={formStyles.error}>
                                {errors.courseName}
                            </p>
                        )}
                    </div>


                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Faculty</label>
                        <select
                            value={formData.faculty}
                            onChange={(e) =>
                                handleChange("faculty", e.target.value)
                            }
                            className={formStyles.input}
                            disabled={isLoading}
                        >
                            <option value="">-- select faculty --</option>
                            {facultyOptions.map((faculty) => (
                                <option key={faculty} value={faculty}>
                                    {faculty}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Majoring</label>
                        {formData.majoring.map((major, index) => (
                            <div key={index} className={formStyles.arrayItem}>
                                <div className={formStyles.input}>{major}</div>
                                <button
                                    type="button"
                                    onClick={() => removeMajor(index)}
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                >
                                    <FiX />
                                </button>
                            </div>
                        ))}
                        <input
                            type="text"
                            value={majorDraft}
                            onChange={(e) => setMajorDraft(e.target.value)}
                            placeholder="Type a major"
                            className={formStyles.input}
                            disabled={isLoading}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    addMajor(majorDraft);
                                }
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => addMajor(majorDraft)}
                            className={formStyles.addBtn}
                            disabled={isLoading || !majorDraft.trim()}
                        >
                            <FiPlus /> Add Major
                        </button>
                    </div>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Campuses</label>
                        <div className={formStyles.campusList}>
                            {campusOptions.map((campusName) => {
                                const campus = formData.campuses.find(
                                    (item) => item.name === campusName,
                                );
                                return (
                                    <div key={campusName}>
                                        <label className={formStyles.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                checked={!!campus}
                                                onChange={() =>
                                                    toggleCampus(campusName)
                                                }
                                                disabled={isLoading}
                                            />{" "}
                                            {campusName}
                                        </label>
                                        {campus && (
                                            <div className={formStyles.campusSettings}>
                                                <span className={formStyles.campusLanguageLabel}>
                                                    Instruction languages
                                                </span>
                                                <div className={formStyles.languageOptions}>
                                                    {languageSubjects.map((subject) => {
                                                        const selectedLanguages = (
                                                            campus.languages || []
                                                        ).map(
                                                            (value) =>
                                                                languageSubjects.find(
                                                                    (item) =>
                                                                        item._id === value ||
                                                                        item.name === value,
                                                                )?._id || value,
                                                        );
                                                        return (
                                                            <label
                                                                key={subject._id}
                                                                className={formStyles.languageOption}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedLanguages.includes(
                                                                        subject._id,
                                                                    )}
                                                                    onChange={() =>
                                                                        toggleCampusLanguage(
                                                                            campusName,
                                                                            subject._id,
                                                                        )
                                                                    }
                                                                    disabled={isLoading}
                                                                />
                                                                <span>{subject.name}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    placeholder="Min language % (optional)"
                                                    value={
                                                        campus.minLanguagePercentage
                                                    }
                                                    onChange={(e) =>
                                                        updateCampus(
                                                            campusName,
                                                            "minLanguagePercentage",
                                                            e.target.value,
                                                        )
                                                    }
                                                    className={formStyles.input}
                                                    disabled={isLoading}
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>
                            Qualification Level
                        </label>
                        <select
                            value={formData.qualificationLevel}
                            onChange={(e) =>
                                handleChange(
                                    "qualificationLevel",
                                    e.target.value,
                                )
                            }
                            className={formStyles.input}
                            disabled={isLoading}
                        >
                            <option value="">
                                -- select qualification level --
                            </option>
                            {levelOptions.map((level) => (
                                <option key={level} value={level}>
                                    {level}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Duration</label>
                        <select
                            value={formData.duration}
                            onChange={(e) =>
                                handleChange("duration", e.target.value)
                            }
                            className={formStyles.input}
                            disabled={isLoading}
                        >
                            <option value="">-- select duration --</option>
                            {durationOptions.map((d) => (
                                <option key={d} value={d}>
                                    {d}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>
                            Method of Study
                        </label>
                        <select
                            value={formData.methodOfStudy}
                            onChange={(e) =>
                                handleChange("methodOfStudy", e.target.value)
                            }
                            className={formStyles.input}
                            disabled={isLoading}
                        >
                            {methodOptions.map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Aps section */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        APS Requirement (General)
                    </h2>
                    <input
                        type="number"
                        value={formData.apsRequirement}
                        onChange={(e) =>
                            handleChange("apsRequirement", e.target.value)
                        }
                        className={formStyles.input}
                        disabled={isLoading}
                        min="0"
                    />
                </div>

                {/* Career Choices */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>Career Choices</h2>
                    <div className={formStyles.arrayField}>
                        {formData.careerChoices.map((choice, idx) => (
                            <div key={idx} className={formStyles.arrayItem}>
                                <div
                                    className={formStyles.input}
                                    style={{ display: "block" }}
                                >
                                    {choice}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeCareerChoice(idx)}
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                >
                                    <FiX />
                                </button>
                            </div>
                        ))}
                        <div className={formStyles.arrayItem}>
                            <input
                                type="text"
                                value={careerChoiceDraft}
                                onChange={(e) =>
                                    setCareerChoiceDraft(e.target.value)
                                }
                                className={formStyles.input}
                                disabled={isLoading}
                                placeholder="Career option"
                            />
                            <button
                                type="button"
                                onClick={addCareerChoice}
                                className={formStyles.addBtn}
                                disabled={
                                    isLoading || !careerChoiceDraft.trim()
                                }
                            >
                                <FiPlus /> Add
                            </button>
                        </div>
                    </div>
                </div>

                {/* Notes */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>Notes</h2>
                    <div className={formStyles.arrayField}>
                        {formData.notes.map((note, idx) => (
                            <div key={idx} className={formStyles.arrayItem}>
                                <div
                                    className={formStyles.input}
                                    style={{ display: "block" }}
                                >
                                    {note}
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            notes: prev.notes.filter(
                                                (_, i) => i !== idx,
                                            ),
                                        }))
                                    }
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                >
                                    <FiX />
                                </button>
                            </div>
                        ))}
                        <div className={formStyles.arrayItem}>
                            <input
                                type="text"
                                value={noteDraft}
                                onChange={(e) => setNoteDraft(e.target.value)}
                                className={formStyles.input}
                                disabled={isLoading}
                                placeholder="- Bullet point"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const trimmed = noteDraft.trim();
                                    if (!trimmed) return;
                                    setFormData((prev) => ({
                                        ...prev,
                                        notes: [...prev.notes, trimmed],
                                    }));
                                    setNoteDraft("");
                                }}
                                className={formStyles.addBtn}
                                disabled={isLoading || !noteDraft.trim()}
                            >
                                <FiPlus /> Add Note
                            </button>
                        </div>
                    </div>
                </div>

                {/* Language Requirements */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Language Requirements
                    </h2>
                    <p
                        style={{
                            fontSize: "0.9em",
                            color: "#666",
                            marginBottom: "1rem",
                        }}
                    >
                        Add languages with different percentage requirements for
                        Home Language vs Additional Language
                    </p>
                    <div className={formStyles.arrayField}>
                        {formData.languageRequirements.map((req, idx) => (
                            <div
                                key={idx}
                                style={{
                                    border: "1px solid #d1d5db",
                                    padding: "1rem",
                                    marginBottom: "1rem",
                                    borderRadius: "8px",
                                    backgroundColor: "#f9fafb",
                                }}
                            >
                                <div className={formStyles.fieldGroup}>
                                    <label className={formStyles.label}>
                                        Language
                                    </label>
                                    <select
                                        value={req.subjectId}
                                        onChange={(e) =>
                                            updateLanguageRequirement(
                                                idx,
                                                "subjectId",
                                                e.target.value,
                                            )
                                        }
                                        className={formStyles.input}
                                    >
                                        <option value="">
                                            -- select language --
                                        </option>
                                        {getAvailableLanguageSubjects(idx).map(
                                            (s) => (
                                                <option
                                                    key={s._id}
                                                    value={s._id}
                                                >
                                                    {s.name}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </div>

                                <div className={formStyles.fieldGroup}>
                                    <label className={formStyles.label}>
                                        Home Language %
                                    </label>
                                    <input
                                        type="number"
                                        placeholder="Optional"
                                        value={req.homeLanguagePercentage}
                                        onChange={(e) =>
                                            updateLanguageRequirement(
                                                idx,
                                                "homeLanguagePercentage",
                                                e.target.value,
                                            )
                                        }
                                        className={formStyles.input}
                                        min="0"
                                        max="100"
                                    />
                                </div>

                                <div className={formStyles.fieldGroup}>
                                    <label className={formStyles.label}>
                                        Additional Language %
                                    </label>
                                    <input
                                        type="number"
                                        placeholder="Optional"
                                        value={req.additionalLanguagePercentage}
                                        onChange={(e) =>
                                            updateLanguageRequirement(
                                                idx,
                                                "additionalLanguagePercentage",
                                                e.target.value,
                                            )
                                        }
                                        className={formStyles.input}
                                        min="0"
                                        max="100"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        removeLanguageRequirement(idx)
                                    }
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                    style={{ marginTop: "0.5rem" }}
                                >
                                    <FiX /> Remove Language
                                </button>
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={addLanguageRequirement}
                            className={formStyles.addBtn}
                            disabled={isLoading}
                        >
                            <FiPlus /> Add Language Requirement
                        </button>
                    </div>
                </div>

                {/* Subject Requirements (AND logic) */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Subject Requirements (AND logic)
                    </h2>
                    <p
                        style={{
                            fontSize: "0.9em",
                            color: "#666",
                            marginBottom: "1rem",
                        }}
                    >
                        Student must meet ALL of these requirements
                    </p>
                    <div className={formStyles.arrayField}>
                        {formData.subjectRequirements.map((req, idx) => (
                            <div key={idx} className={formStyles.arrayItem}>
                                <select
                                    value={req.subjectId}
                                    onChange={(e) =>
                                        updateSubjectRequirement(
                                            idx,
                                            "subjectId",
                                            e.target.value,
                                        )
                                    }
                                    className={formStyles.input}
                                >
                                    <option value="">
                                        -- select subject --
                                    </option>
                                    {getAvailableSubjectsForAND(idx).map(
                                        (s) => (
                                            <option key={s._id} value={s._id}>
                                                {s.name}
                                            </option>
                                        ),
                                    )}
                                </select>
                                <input
                                    type="number"
                                    placeholder="%"
                                    value={req.percentage}
                                    onChange={(e) =>
                                        updateSubjectRequirement(
                                            idx,
                                            "percentage",
                                            e.target.value,
                                        )
                                    }
                                    className={formStyles.input}
                                    min="0"
                                    max="100"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        removeSubjectRequirement(idx)
                                    }
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                >
                                    <FiX />
                                </button>
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={addSubjectRequirement}
                            className={formStyles.addBtn}
                            disabled={isLoading}
                        >
                            <FiPlus /> Add Subject Requirement (AND)
                        </button>
                    </div>
                </div>

                {/* Subject Requirement Groups (OR within groups) */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Subject Requirement Groups (OR logic)
                    </h2>
                    <p
                        style={{
                            fontSize: "0.9em",
                            color: "#666",
                            marginBottom: "1rem",
                        }}
                    >
                        Student must meet ONE option from each group
                    </p>
                    {formData.subjectRequirementGroups.map((group, gIdx) => (
                        <div
                            key={gIdx}
                            style={{
                                border: "2px solid #00563b",
                                padding: "1.5rem",
                                marginBottom: "1.5rem",
                                borderRadius: "8px",
                                backgroundColor: "#f0fdf4",
                            }}
                        >
                            <h4
                                style={{
                                    color: "#00563b",
                                    marginBottom: "1rem",
                                }}
                            >
                                Group #{gIdx + 1}
                            </h4>
                            <div className={formStyles.arrayField}>
                                {group.map((item, iIdx) => (
                                    <div
                                        key={iIdx}
                                        className={formStyles.arrayItem}
                                    >
                                        <select
                                            value={item.subjectId}
                                            onChange={(e) =>
                                                updateGroupItem(
                                                    gIdx,
                                                    iIdx,
                                                    "subjectId",
                                                    e.target.value,
                                                )
                                            }
                                            className={formStyles.input}
                                        >
                                            <option value="">
                                                -- select subject --
                                            </option>
                                            {getAvailableSubjectsForGroup(
                                                gIdx,
                                                iIdx,
                                            ).map((s) => (
                                                <option
                                                    key={s._id}
                                                    value={s._id}
                                                >
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            placeholder="%"
                                            value={item.percentage}
                                            onChange={(e) =>
                                                updateGroupItem(
                                                    gIdx,
                                                    iIdx,
                                                    "percentage",
                                                    e.target.value,
                                                )
                                            }
                                            className={formStyles.input}
                                            min="0"
                                            max="100"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeGroupItem(gIdx, iIdx)
                                            }
                                            className={formStyles.removeBtn}
                                            disabled={isLoading}
                                        >
                                            <FiX />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => addGroupItem(gIdx)}
                                    className={formStyles.addBtn}
                                    disabled={isLoading}
                                >
                                    <FiPlus /> Add item to group
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => removeGroup(gIdx)}
                                className={formStyles.removeBtn}
                                disabled={isLoading}
                                style={{ marginTop: "1rem" }}
                            >
                                <FiX /> Remove Group
                            </button>
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={addGroup}
                        className={formStyles.addBtn}
                        disabled={isLoading}
                    >
                        <FiPlus /> Add Group
                    </button>
                </div>

                
                {/* Submit */}
                <div className={formStyles.actions}>
                    <button
                        type="button"
                        onClick={handleDeleteCourse}
                        disabled={isLoading || isDeleting}
                        className={formStyles.deleteBtn}
                    >
                        <FiTrash2 />
                        {isDeleting ? "Deleting..." : "Delete Course"}
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || isDeleting}
                        className={formStyles.submitBtn}
                    >
                        {isLoading ? "Updating..." : "Update Course"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function EditCourseDUTPage() {
    return (
        <Suspense
            fallback={
                <div style={{ padding: "2rem", textAlign: "center" }}>
                    Loading...
                </div>
            }
        >
            <EditCourseDUTContent />
        </Suspense>
    );
}
