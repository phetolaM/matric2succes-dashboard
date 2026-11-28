"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { FiArrowLeft, FiPlus, FiX } from "react-icons/fi";
import styles from "../../shared.module.css";
import formStyles from "../RUForm.module.css";

const UNIVERSITY_CODE = "ru";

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
    "Faculty of Humanities",
    "Faculty of Health Sciences",
    "Faculty of Engineering",
    "Faculty of Education",
    "Faculty of Economic and Management Sciences",
];

const campusOptions = ["Mahikeng", "Potchefstroom", "Vanderbijlpark"];

const languageOperatorOptions = ["both", "either"];

const emptyGroupItem = () => ({ subjectId: "", percentage: "" });

export default function AddCourseWSUPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [errors, setErrors] = useState({});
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
        languageRequirementOperator: "both",
        languageRequirements: [],
        languageRequirementRules: [],
        subjectRequirements: [],
        subjectRequirementGroups: [],
        notes: [],
    });

    // Fetch subjects on mount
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
                const languages = campus.languages.includes(languageId)
                    ? campus.languages.filter((id) => id !== languageId)
                    : [...campus.languages, languageId];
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

    // Language requirement rules. Rules are ANDed together; conditions inside
    // a rule use the selected either/both operator.
    const addLanguageRule = () => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: [
                ...prev.languageRequirementRules,
                {
                    operator: "either",
                    conditions: [
                        {
                            subjectId: "",
                            role: "either",
                            subjectOnly: false,
                            percentage: "",
                            homeLanguagePercentage: "",
                            additionalLanguagePercentage: "",
                        },
                    ],
                },
            ],
        }));
    };

    const updateLanguageRule = (index, key, value) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: prev.languageRequirementRules.map(
                (item, i) => (i === index ? { ...item, [key]: value } : item),
            ),
        }));
    };

    const updateLanguageCondition = (ruleIndex, conditionIndex, key, value) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: prev.languageRequirementRules.map(
                (rule, i) =>
                    i === ruleIndex
                        ? {
                              ...rule,
                              conditions: rule.conditions.map((condition, j) =>
                                  j === conditionIndex
                                      ? { ...condition, [key]: value }
                                      : condition,
                              ),
                          }
                        : rule,
            ),
        }));
    };

    const getAvailableLanguageSubjectsForRule = (ruleIndex, conditionIndex) => {
        const selectedSubjectIds =
            formData.languageRequirementRules[ruleIndex]?.conditions
                .map((condition, index) =>
                    index === conditionIndex ? null : condition.subjectId,
                )
                .filter(Boolean) || [];

        return languageSubjects.filter(
            (subject) => !selectedSubjectIds.includes(subject._id),
        );
    };

    const addLanguageCondition = (ruleIndex) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: prev.languageRequirementRules.map(
                (rule, i) =>
                    i === ruleIndex
                        ? {
                              ...rule,
                              conditions: [
                                  ...rule.conditions,
                                  {
                                      subjectId: "",
                                      role: "either",
                                      subjectOnly: false,
                                      percentage: "",
                                      homeLanguagePercentage: "",
                                      additionalLanguagePercentage: "",
                                  },
                              ],
                          }
                        : rule,
            ),
        }));
    };

    const removeLanguageCondition = (ruleIndex, conditionIndex) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: prev.languageRequirementRules.map(
                (rule, i) =>
                    i === ruleIndex
                        ? {
                              ...rule,
                              conditions: rule.conditions.filter(
                                  (_, j) => j !== conditionIndex,
                              ),
                          }
                        : rule,
            ),
        }));
    };

    const removeLanguageRule = (index) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirementRules: prev.languageRequirementRules.filter(
                (_, i) => i !== index,
            ),
        }));
    };

    const addLanguageRequirement = () => {
        setFormData((prev) => ({
            ...prev,
            languageRequirements: [
                ...prev.languageRequirements,
                {
                    subjectId: "",
                    homeLanguageSubjects: [],
                    additionalLanguageSubjects: [],
                    homeLanguagePercentage: "",
                    additionalLanguagePercentage: "",
                },
            ],
        }));
    };

    const toggleLanguageRequirementSubject = (index, role, subjectId) => {
        setFormData((prev) => ({
            ...prev,
            languageRequirements: prev.languageRequirements.map((item, i) => {
                if (i !== index) return item;
                const key =
                    role === "home"
                        ? "homeLanguageSubjects"
                        : "additionalLanguageSubjects";
                const subjects = item[key] || [];
                return {
                    ...item,
                    [key]: subjects.includes(subjectId)
                        ? subjects.filter((id) => id !== subjectId)
                        : [...subjects, subjectId],
                };
            }),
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
                        languages: campus.languages,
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
                    .filter(
                        (lr) =>
                            lr.subjectId ||
                            lr.homeLanguageSubjects?.length ||
                            lr.additionalLanguageSubjects?.length,
                    )
                    .map((lr) => ({
                        subjectId: lr.subjectId || undefined,
                        homeLanguageSubjects: lr.homeLanguageSubjects || [],
                        additionalLanguageSubjects:
                            lr.additionalLanguageSubjects || [],
                        homeLanguagePercentage: lr.homeLanguagePercentage
                            ? Number(lr.homeLanguagePercentage)
                            : undefined,
                        additionalLanguagePercentage:
                            lr.additionalLanguagePercentage
                                ? Number(lr.additionalLanguagePercentage)
                                : undefined,
                    })),
                languageRequirementRules: formData.languageRequirementRules
                    .map((rule) => ({
                        operator: rule.operator,
                        conditions: rule.conditions
                            .filter(
                                (condition) =>
                                    condition.subjectId &&
                                    (condition.subjectOnly ||
                                        (condition.role === "either"
                                            ? condition.homeLanguagePercentage !== "" &&
                                              condition.homeLanguagePercentage != null &&
                                              condition.additionalLanguagePercentage !== "" &&
                                              condition.additionalLanguagePercentage != null
                                            : condition.percentage !== "")),
                            )
                            .map((condition) => ({
                                subjectId: condition.subjectId,
                                role: condition.role,
                                subjectOnly: Boolean(condition.subjectOnly),
                                ...(condition.role === "either"
                                    ? {
                                          homeLanguagePercentage: normInt(
                                              condition.homeLanguagePercentage,
                                          ),
                                          additionalLanguagePercentage: normInt(
                                              condition.additionalLanguagePercentage,
                                          ),
                                      }
                                    : {
                                          percentage: normInt(condition.percentage),
                                      }),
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
                `/api/course-collections/${UNIVERSITY_CODE}`,
                {
                    method: "POST",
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
            setError(err?.message || "Failed to create course");
            setIsLoading(false);
        }
    };

    return (
        <div className={`${styles.container} ${formStyles.root}`}>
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
                    <p className={styles.label}>Add Course</p>
                    <h1 className={styles.title}>iYunivesithi Walter Sisulu</h1>
                </div>
            </header>``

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

                    <div className={formStyles.grid}>
                        <div
                            className={`${formStyles.fieldGroup} ${formStyles["fieldGroup--full"]}`}
                        >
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
                                    errors.courseName
                                        ? formStyles.inputError
                                        : ""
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
                                    handleChange(
                                        "methodOfStudy",
                                        e.target.value,
                                    )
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

                        <div className={formStyles.fieldGroup}>
                            <label className={formStyles.label}>
                                APS Requirement (General)
                            </label>
                            <input
                                type="number"
                                value={formData.apsRequirement}
                                onChange={(e) =>
                                    handleChange(
                                        "apsRequirement",
                                        e.target.value,
                                    )
                                }
                                className={formStyles.input}
                                disabled={isLoading}
                                min="0"
                            />
                        </div>
                    </div>

                    {/* Majoring — full width */}
                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Majoring</label>
                        <div className={formStyles.arrayField}>
                            {formData.majoring.map((major, index) => (
                                <div
                                    key={index}
                                    className={formStyles.arrayItem}
                                >
                                    <div className={formStyles.arrayValue}>
                                        {major}
                                    </div>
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
                            <div className={formStyles.arrayItem}>
                                <input
                                    type="text"
                                    value={majorDraft}
                                    onChange={(e) =>
                                        setMajorDraft(e.target.value)
                                    }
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
                                    <FiPlus /> Add
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Campuses — full width */}
                    <div className={formStyles.fieldGroup}>
                        <label className={formStyles.label}>Campuses</label>
                        <div className={formStyles.campusList}>
                            {campusOptions.map((campusName) => {
                                const campus = formData.campuses.find(
                                    (item) => item.name === campusName,
                                );
                                return (
                                    <div
                                        key={campusName}
                                        className={formStyles.campusCard}
                                    >
                                        <label
                                            className={formStyles.checkboxLabel}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={!!campus}
                                                onChange={() =>
                                                    toggleCampus(campusName)
                                                }
                                                disabled={isLoading}
                                            />
                                            {campusName}
                                        </label>
                                        {campus && (
                                            <div
                                                className={
                                                    formStyles.campusSettings
                                                }
                                            >
                                                <span
                                                    className={
                                                        formStyles.campusLanguageLabel
                                                    }
                                                >
                                                    Instruction languages
                                                </span>
                                                <div
                                                    className={
                                                        formStyles.languageOptions
                                                    }
                                                >
                                                    {languageSubjects.map(
                                                        (subject) => (
                                                            <label
                                                                key={
                                                                    subject._id
                                                                }
                                                                className={
                                                                    formStyles.languageOption
                                                                }
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={campus.languages.includes(
                                                                        subject._id,
                                                                    )}
                                                                    onChange={() =>
                                                                        toggleCampusLanguage(
                                                                            campusName,
                                                                            subject._id,
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        isLoading
                                                                    }
                                                                />
                                                                <span>
                                                                    {
                                                                        subject.name
                                                                    }
                                                                </span>
                                                            </label>
                                                        ),
                                                    )}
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
                </div>

                {/* Career Choices */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>Career Choices</h2>
                    <div className={formStyles.arrayField}>
                        {formData.careerChoices.map((choice, idx) => (
                            <div key={idx} className={formStyles.arrayItem}>
                                <div className={formStyles.arrayValue}>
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
                                <div className={formStyles.arrayValue}>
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
                    <p className={formStyles.sectionHint}>
                        Select the accepted Home Language and Additional/FAL
                        subjects. Percentages are not required for this type of
                        requirement.
                    </p>
                    <div className={formStyles.arrayField}>
                        {formData.languageRequirements.map((req, idx) => (
                            <div key={idx} className={formStyles.ruleCard}>
                                {[
                                    ["home", "Home Language subjects"],
                                    [
                                        "additional",
                                        "Additional/FAL Language subjects",
                                    ],
                                ].map(([role, label]) => {
                                    const key =
                                        role === "home"
                                            ? "homeLanguageSubjects"
                                            : "additionalLanguageSubjects";
                                    return (
                                        <div
                                            key={role}
                                            className={formStyles.fieldGroup}
                                        >
                                            <label className={formStyles.label}>
                                                {label}
                                            </label>
                                            <div
                                                className={
                                                    formStyles.languageOptions
                                                }
                                            >
                                                <label
                                                    className={
                                                        formStyles.languageOption
                                                    }
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(
                                                            req[key]?.includes(
                                                                "all",
                                                            ),
                                                        )}
                                                        onChange={() =>
                                                            toggleLanguageRequirementSubject(
                                                                idx,
                                                                role,
                                                                "all",
                                                            )
                                                        }
                                                    />
                                                    Any language
                                                </label>
                                                {languageSubjects.map(
                                                    (subject) => (
                                                        <label
                                                            key={subject._id}
                                                            className={
                                                                formStyles.languageOption
                                                            }
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={Boolean(
                                                                    req[key]?.includes(
                                                                        subject._id,
                                                                    ),
                                                                )}
                                                                onChange={() =>
                                                                    toggleLanguageRequirementSubject(
                                                                        idx,
                                                                        role,
                                                                        subject._id,
                                                                    )
                                                                }
                                                            />
                                                            {subject.name}
                                                        </label>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                <div className={formStyles.ruleCardActions}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeLanguageRequirement(idx)
                                        }
                                        className={formStyles.removeBtn}
                                        disabled={isLoading}
                                    >
                                        <FiX /> Remove Language
                                    </button>
                                </div>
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

                {/* Composable Language Requirements */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Language Requirement Rules
                    </h2>
                    <p className={formStyles.sectionHint}>
                        Rules are combined with AND. Conditions within a rule
                        can be either OR or AND.
                    </p>
                    {formData.languageRequirementRules.map((rule, ruleIdx) => (
                        <div key={ruleIdx} className={formStyles.ruleCard}>
                            <div className={formStyles.ruleCardHeader}>
                                <span className={formStyles.ruleCardTitle}>
                                    Rule #{ruleIdx + 1}
                                </span>
                                <select
                                    value={rule.operator}
                                    onChange={(e) =>
                                        updateLanguageRule(
                                            ruleIdx,
                                            "operator",
                                            e.target.value,
                                        )
                                    }
                                    className={formStyles.input}
                                    style={{ maxWidth: 260 }}
                                    disabled={isLoading}
                                >
                                    <option value="either">
                                        Either condition (OR)
                                    </option>
                                    <option value="both">
                                        All conditions (AND)
                                    </option>
                                </select>
                            </div>
                            {rule.conditions.map((condition, conditionIdx) => (
                                <div
                                    key={conditionIdx}
                                    className={formStyles.arrayItem}
                                >
                                    <select
                                        value={condition.subjectId}
                                        onChange={(e) =>
                                            updateLanguageCondition(
                                                ruleIdx,
                                                conditionIdx,
                                                "subjectId",
                                                e.target.value,
                                            )
                                        }
                                        className={formStyles.input}
                                        disabled={isLoading}
                                    >
                                        <option value="">
                                            -- select language --
                                        </option>
                                        <option value="all">Any language</option>
                                        {getAvailableLanguageSubjectsForRule(
                                            ruleIdx,
                                            conditionIdx,
                                        ).map((subject) => (
                                            <option
                                                key={subject._id}
                                                value={subject._id}
                                            >
                                                {subject.name}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        value={condition.role}
                                        onChange={(e) =>
                                            updateLanguageCondition(
                                                ruleIdx,
                                                conditionIdx,
                                                "role",
                                                e.target.value,
                                            )
                                        }
                                        className={formStyles.input}
                                        disabled={isLoading}
                                    >
                                        <option value="either">
                                            Home or additional
                                        </option>
                                        <option value="home">
                                            Home language
                                        </option>
                                        <option value="additional">
                                            Additional language
                                        </option>
                                        <option value="both">
                                            Home AND additional
                                        </option>
                                    </select>
                                    {condition.role === "either" ? (
                                        <>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                placeholder="Home language minimum %"
                                                value={
                                                    condition.homeLanguagePercentage ??
                                                    ""
                                                }
                                                onChange={(e) =>
                                                    updateLanguageCondition(
                                                        ruleIdx,
                                                        conditionIdx,
                                                        "homeLanguagePercentage",
                                                        e.target.value,
                                                    )
                                                }
                                                className={formStyles.input}
                                                disabled={isLoading}
                                                required
                                            />
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                placeholder="Additional language minimum %"
                                                value={
                                                    condition.additionalLanguagePercentage ??
                                                    ""
                                                }
                                                onChange={(e) =>
                                                    updateLanguageCondition(
                                                        ruleIdx,
                                                        conditionIdx,
                                                        "additionalLanguagePercentage",
                                                        e.target.value,
                                                    )
                                                }
                                                className={formStyles.input}
                                                disabled={isLoading}
                                                required
                                            />
                                        </>
                                    ) : (
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            placeholder={
                                                condition.role === "both"
                                                    ? "Home AND additional minimum %"
                                                    : "Minimum %"
                                            }
                                            value={condition.percentage ?? ""}
                                            onChange={(e) =>
                                                updateLanguageCondition(
                                                    ruleIdx,
                                                    conditionIdx,
                                                    "percentage",
                                                    e.target.value,
                                                )
                                            }
                                            className={formStyles.input}
                                            disabled={isLoading}
                                            required
                                        />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeLanguageCondition(
                                                ruleIdx,
                                                conditionIdx,
                                            )
                                        }
                                        className={formStyles.removeBtn}
                                        disabled={isLoading}
                                    >
                                        <FiX />
                                    </button>
                                </div>
                            ))}
                            <div className={formStyles.ruleCardActions}>
                                <button
                                    type="button"
                                    onClick={() => addLanguageCondition(ruleIdx)}
                                    className={formStyles.addBtn}
                                    disabled={isLoading}
                                >
                                    <FiPlus /> Add condition
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeLanguageRule(ruleIdx)}
                                    className={formStyles.removeBtn}
                                    disabled={isLoading}
                                >
                                    <FiX /> Remove rule
                                </button>
                            </div>
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={addLanguageRule}
                        className={formStyles.addBtn}
                        disabled={isLoading}
                    >
                        <FiPlus /> Add language rule
                    </button>
                </div>

                {/* Subject Requirements (AND logic) */}
                <div className={formStyles.section}>
                    <h2 className={formStyles.sectionTitle}>
                        Subject Requirements (AND logic)
                    </h2>
                    <p className={formStyles.sectionHint}>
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
                                    style={{ maxWidth: 110 }}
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
                    <p className={formStyles.sectionHint}>
                        Student must meet ONE option from each group
                    </p>
                    {formData.subjectRequirementGroups.map((group, gIdx) => (
                        <div key={gIdx} className={formStyles.orGroupCard}>
                            <span className={formStyles.orGroupTitle}>
                                Group #{gIdx + 1}
                            </span>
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
                                            style={{ maxWidth: 110 }}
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
                        type="submit"
                        disabled={isLoading}
                        className={formStyles.submitBtn}
                    >
                        {isLoading ? "Creating..." : "Create Course"}
                    </button>
                </div>
            </form>
        </div>
    );
}