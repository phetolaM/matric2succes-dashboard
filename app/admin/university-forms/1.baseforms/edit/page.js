// "use client";

// import { useRouter, useSearchParams } from "next/navigation";
// import { useState, useEffect, Suspense } from "react";
// import { FiArrowLeft, FiPlus, FiTrash2, FiX } from "react-icons/fi";


// import styles from "../../shared.module.css";
// import formStyles from "../1.Module.css";
// import {
//     UNIVERSITY_CODE, UNIVERSITY_NAME, CAMPUS_OPTIONS, FACULTY_OPTIONS,
//     DURATION_OPTIONS, METHOD_OPTIONS, LEVEL_OPTIONS, LANGUAGE_RULE_OPTIONS,
//     defaultCourseData, buildCoursePayload, validateCourse,
//     emptyAdditionalSubjects, emptyGroup, emptyRequirement,
//     formatLabel, availableSubjectsForAnd, availableSubjectsForGroupOption,
//      normalizeCourse,   //<- add this line in the EDIT page only
// } from "../1.CourseNormilizer";



// function EditCourseSMUContent() {
//     const router = useRouter();
//     const searchParams = useSearchParams();
//     const courseId = searchParams.get("id");

//     const [isLoading, setIsLoading] = useState(false);
//     const [isDeleting, setIsDeleting] = useState(false);
//     const [isLoadingCourse, setIsLoadingCourse] = useState(true);
//     const [error, setError] = useState("");
//     const [errors, setErrors] = useState({});
//     const [subjects, setSubjects] = useState([]);
//     const [languageSubjects, setLanguageSubjects] = useState([]);
//     const [careerDraft, setCareerDraft] = useState("");
//     const [noteDraft, setNoteDraft] = useState("");
//     const [campusDraft, setCampusDraft] = useState("");

//   const [formData, setFormData] = useState(() => defaultCourseData());

//     useEffect(() => {
//         const fetchSubjects = async () => {
//             try {
//                 const res = await fetch("/api/subjects");
//                 if (!res.ok) throw new Error("Failed to fetch subjects");
//                 const data = await res.json();
//                 const sorted = (data || []).sort((a, b) =>
//                     a.name.localeCompare(b.name),
//                 );
//                 setSubjects(sorted);
//                 setLanguageSubjects(
//                     sorted.filter((s) => s.isLanguage === true),
//                 );
//             } catch (err) {
//                 console.error("Failed to fetch subjects:", err);
//             }
//         };
//         fetchSubjects();
//     }, []);

//     useEffect(() => {
//         if (!courseId) return;
//         const fetchCourse = async () => {
//             try {
//                 setIsLoadingCourse(true);
//                 const res = await fetch(
//                     `/api/course-collections/${UNIVERSITY_CODE}?courseId=${courseId}`,
//                 );
//                 if (!res.ok) throw new Error("Course not found");
//                 const data = await res.json();
//                setFormData(normalizeCourse(data));
//             } catch (err) {
//                 console.error("Failed to fetch course:", err);
//                 setError(err?.message || "Failed to load course");
//             } finally {
//                 setIsLoadingCourse(false);
//             }
//         };
//         fetchCourse();
//     }, [courseId]);

//     const update = (field, value) => {
//         setFormData((prev) => ({ ...prev, [field]: value }));
//         if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
//     };

//     // Campuses
//     const addCampus = () => {
//         if (!campusDraft) return;
//         if (formData.campuses.includes(campusDraft)) {
//             setCampusDraft("");
//             return;
//         }
//         update("campuses", [...formData.campuses, campusDraft]);
//         setCampusDraft("");
//     };
//     const removeCampus = (name) =>
//         update(
//             "campuses",
//             formData.campuses.filter((c) => c !== name),
//         );
//     const removeLegacyCampus = (name) =>
//         update(
//             "legacyCampuses",
//             formData.legacyCampuses.filter((c) => c !== name),
//         );

//     // Career & Notes
//     const addCareer = () => {
//         const t = careerDraft.trim();
//         if (!t) return;
//         update("careerChoices", [...formData.careerChoices, t]);
//         setCareerDraft("");
//     };
//     const removeCareer = (i) =>
//         update(
//             "careerChoices",
//             formData.careerChoices.filter((_, j) => j !== i),
//         );
//     const addNote = () => {
//         const t = noteDraft.trim();
//         if (!t) return;
//         update("notes", [...formData.notes, t]);
//         setNoteDraft("");
//     };
//     const removeNote = (i) =>
//         update(
//             "notes",
//             formData.notes.filter((_, j) => j !== i),
//         );

//     // Language
//     const addLangReq = () =>
//         update("additionalLanguageRequirements", [
//             ...formData.additionalLanguageRequirements,
//             { kind: "african", subjectId: "", percentage: "" }, // kind is hardcoded to african here
//         ]);
//     const updateLangReq = (i, key, value) =>
//         update(
//             "additionalLanguageRequirements",
//             formData.additionalLanguageRequirements.map((item, j) =>
//                 j === i ? { ...item, [key]: value } : item,
//             ),
//         );
//     const removeLangReq = (i) =>
//         update(
//             "additionalLanguageRequirements",
//             formData.additionalLanguageRequirements.filter((_, j) => j !== i),
//         );

//     // Subject AND
//     const addSubjectReq = () =>
//         update("subjectRequirements", [
//             ...formData.subjectRequirements,
//             emptyRequirement(),
//         ]);
//     const updateSubjectReq = (i, key, value) =>
//         update(
//             "subjectRequirements",
//             formData.subjectRequirements.map((item, j) =>
//                 j === i ? { ...item, [key]: value } : item,
//             ),
//         );
//     const removeSubjectReq = (i) =>
//         update(
//             "subjectRequirements",
//             formData.subjectRequirements.filter((_, j) => j !== i),
//         );

//     // OR Groups
//     const addGroup = () =>
//         update("subjectRequirementGroups", [
//             ...formData.subjectRequirementGroups,
//             emptyGroup(),
//         ]);
//     const removeGroup = (gIdx) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.filter((_, i) => i !== gIdx),
//         );
//     const updateGroup = (gIdx, key, value) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx ? { ...g, [key]: value } : g,
//             ),
//         );
//     const addGroupOption = (gIdx) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx
//                     ? { ...g, options: [...g.options, emptyRequirement()] }
//                     : g,
//             ),
//         );
//     const updateGroupOption = (gIdx, iIdx, key, value) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx
//                     ? {
//                           ...g,
//                           options: g.options.map((o, j) =>
//                               j === iIdx ? { ...o, [key]: value } : o,
//                           ),
//                       }
//                     : g,
//             ),
//         );
//     const removeGroupOption = (gIdx, iIdx) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx
//                     ? { ...g, options: g.options.filter((_, j) => j !== iIdx) }
//                     : g,
//             ),
//         );

//     const toggleGroupTail = (gIdx) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx
//                     ? {
//                           ...g,
//                           additionalSubjects: g.additionalSubjects
//                               ? null
//                               : emptyAdditionalSubjects(),
//                       }
//                     : g,
//             ),
//         );
//     const updateGroupTail = (gIdx, key, value) =>
//         update(
//             "subjectRequirementGroups",
//             formData.subjectRequirementGroups.map((g, i) =>
//                 i === gIdx
//                     ? {
//                           ...g,
//                           additionalSubjects: {
//                               ...g.additionalSubjects,
//                               [key]: value,
//                           },
//                       }
//                     : g,
//             ),
//         );

//     // Standalone Additional Subjects
//     const addAdditionalReq = () =>
//         update("additionalSubjectsRequirement", emptyAdditionalSubjects());
//     const updateAdditionalReq = (key, value) =>
//         update("additionalSubjectsRequirement", {
//             ...formData.additionalSubjectsRequirement,
//             [key]: value,
//         });
//       const removeAdditionalReq = () =>
//         update("additionalSubjectsRequirement", { __removed: true });

//     // Streams
//     const updateExtendedAps = (key, value) =>
//         update("extendedStream", {
//             ...formData.extendedStream,
//             aps: { ...formData.extendedStream.aps, [key]: value },
//         });
//     const updateExtendedField = (key, value) =>
//         update("extendedStream", { ...formData.extendedStream, [key]: value });
//     const toggleExtendedActive = () =>
//         update("extendedStream", {
//             ...formData.extendedStream,
//             active: !formData.extendedStream.active,
//         });


//             // Subjects that are already used elsewhere can't be picked again.
//   const getAvailableSubjectsForAnd = (rowIdx, currentId) =>
//     availableSubjectsForAnd(formData, subjects, rowIdx, currentId);
// const getAvailableSubjectsForGroupOption = (gIdx, optIdx, currentId) =>
//     availableSubjectsForGroupOption(formData, subjects, gIdx, optIdx, currentId);

//   const validate = () => {
//     const e = validateCourse(formData);
//     setErrors(e);
//     return Object.keys(e).length === 0;
// };

//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         if (!validate()) return;
//         if (!courseId) {
//             setError("Course ID is missing. Please reload the page.");
//             return;
//         }
//         try {
//             setIsLoading(true);
//             setError("");
//           const cleanData = buildCoursePayload(formData, { isEdit: true });
//             const res = await fetch(
//                 `/api/course-collections/${UNIVERSITY_CODE}/${courseId}`,
//                 {
//                     method: "PUT",
//                     headers: { "Content-Type": "application/json" },
//                     body: JSON.stringify(cleanData),
//                 },
//             );
//             if (!res.ok) {
//                 const apiError = await res.json().catch(() => ({}));
//                 throw new Error(
//                     apiError?.message ||
//                         `API Error: ${res.status} ${res.statusText}`,
//                 );
//             }
//             router.push(`/admin/course-collection/${UNIVERSITY_CODE}`);
//         } catch (err) {
//             console.error("Failed:", err);
//             setError(err?.message || "Failed to update course");
//             setIsLoading(false);
//         }
//     };

//     const handleDeleteCourse = async () => {
//         if (!courseId) return;
//         if (!window.confirm("Delete this course? This cannot be undone."))
//             return;
//         try {
//             setIsDeleting(true);
//             setError("");
//             const res = await fetch(
//                 `/api/course-collections/${UNIVERSITY_CODE}/${courseId}`,
//                 { method: "DELETE" },
//             );
//             if (!res.ok) {
//                 const apiError = await res.json().catch(() => ({}));
//                 throw new Error(
//                     apiError?.message ||
//                         `API Error: ${res.status} ${res.statusText}`,
//                 );
//             }
//             router.push(`/admin/course-collection/${UNIVERSITY_CODE}`);
//         } catch (err) {
//             console.error("Failed to delete course:", err);
//             setError(err?.message || "Failed to delete course");
//             setIsDeleting(false);
//         }
//     };

//     if (isLoadingCourse) {
//         return (
//             <div className={`${styles.container} ${formStyles.root}`}>
//                 <p>Loading course...</p>
//             </div>
//         );
//     }

//     return (
//         <div className={`${styles.container} ${formStyles.root}`}>
//             <header className={styles.header}>
//                 <button
//                     className={styles.backButton}
//                     onClick={() => router.back()}
//                     type="button"
//                 >
//                     <FiArrowLeft /> Back
//                 </button>
//                 <div>
//                     <p className={styles.label}>Edit Course</p>
//                     <h1 className={styles.title}>{UNIVERSITY_NAME}</h1>
//                 </div>
//             </header>

//             {error && (
//                 <div className={styles.errorCard}>
//                     <p>{error}</p>
//                 </div>
//             )}

//             <form onSubmit={handleSubmit} className={formStyles.form}>
//                 {/* BASIC */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Basic Information
//                     </h2>
//                     <div className={formStyles.grid}>
//                         <div
//                             className={`${formStyles.fieldGroup} ${formStyles["fieldGroup--full"]}`}
//                         >
//                             <label className={formStyles.label}>
//                                 Course Name{" "}
//                                 <span className={formStyles.required}>*</span>
//                             </label>
//                             <input
//                                 className={`${formStyles.input} ${errors.courseName ? formStyles.inputError : ""}`}
//                                 value={formData.courseName}
//                                 onChange={(e) =>
//                                     update("courseName", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             />
//                             {errors.courseName && (
//                                 <p className={formStyles.error}>
//                                     {errors.courseName}
//                                 </p>
//                             )}
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>
//                                 Course Code{" "}
//                                 <span className={formStyles.required}>*</span>
//                             </label>
//                             <input
//                                 className={`${formStyles.input} ${errors.courseCode ? formStyles.inputError : ""}`}
//                                 value={formData.courseCode}
//                                 onChange={(e) =>
//                                     update("courseCode", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             />
//                             {errors.courseCode && (
//                                 <p className={formStyles.error}>
//                                     {errors.courseCode}
//                                 </p>
//                             )}
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>Majoring</label>
//                             <input
//                                 className={formStyles.input}
//                                 value={formData.majoring}
//                                 onChange={(e) =>
//                                     update("majoring", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             />
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>Duration</label>
//                             <select
//                                 className={formStyles.input}
//                                 value={formData.duration}
//                                 onChange={(e) =>
//                                     update("duration", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             >
//                                 <option value="">Select duration...</option>
//                                 {DURATION_OPTIONS.map((d) => (
//                                     <option key={d} value={d}>
//                                         {d}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>
//                                 Method of Study
//                             </label>
//                             <select
//                                 className={formStyles.input}
//                                 value={formData.methodOfStudy}
//                                 onChange={(e) =>
//                                     update("methodOfStudy", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             >
//                                 {METHOD_OPTIONS.map((m) => (
//                                     <option key={m} value={m}>
//                                         {m}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>Faculty</label>
// <select
//     className={formStyles.input}
//     value={formData.faculty || ""}
//     onChange={(e) => update("faculty", e.target.value)}
//     disabled={isLoading}
// >
//     <option value="">-- select faculty --</option>
//     {FACULTY_OPTIONS.map((f) => (
//         <option key={f} value={f}>
//             {formatLabel(f)}
//         </option>
//     ))}
// </select>
//                         </div>
//                         <div className={formStyles.fieldGroup}>
//                             <label className={formStyles.label}>
//                                 Qualification Level
//                             </label>
//                             <select
//                                 className={formStyles.input}
//                                 value={formData.qualificationLevel}
//                                 onChange={(e) =>
//                                     update("qualificationLevel", e.target.value)
//                                 }
//                                 disabled={isLoading}
//                             >
//                                 <option value="">Select level...</option>
//                                 {LEVEL_OPTIONS.map((l) => (
//                                     <option key={l} value={l}>
//                                         {l}
//                                     </option>
//                                 ))}
//                             </select>
//                         </div>
//                     </div>

//                     <div className={formStyles.fieldGroup}>
//                         <label className={formStyles.label}>Campuses</label>
//                         {formData.campuses.length > 0 && (
//                             <div className={formStyles.campusPicker}>
//                                 {formData.campuses.map((c) => (
//                                     <span
//                                         key={c}
//                                         className={formStyles.campusChip}
//                                     >
//                                         {c}{" "}
//                                         <button
//                                             type="button"
//                                             onClick={() => removeCampus(c)}
//                                             disabled={isLoading}
//                                         >
//                                             <FiX />
//                                         </button>
//                                     </span>
//                                 ))}
//                             </div>
//                         )}
//                         {formData.legacyCampuses.length > 0 && (
//                             <div className={formStyles.campusPicker}>
//                                 {formData.legacyCampuses.map((c) => (
//                                     <span
//                                         key={c}
//                                         className={formStyles.campusChip}
//                                         title="Legacy campus"
//                                     >
//                                         {c}{" "}
//                                         <button
//                                             type="button"
//                                             onClick={() =>
//                                                 removeLegacyCampus(c)
//                                             }
//                                             disabled={isLoading}
//                                         >
//                                             <FiX />
//                                         </button>
//                                     </span>
//                                 ))}
//                             </div>
//                         )}
//                         <div className={formStyles.arrayItem}>
//                             <select
//                                 className={formStyles.input}
//                                 value={campusDraft}
//                                 onChange={(e) => setCampusDraft(e.target.value)}
//                                 disabled={isLoading}
//                             >
//                                 <option value="">Select campus...</option>
//                                 {CAMPUS_OPTIONS.map((c) => (
//                                     <option key={c} value={c}>
//                                         {c}
//                                     </option>
//                                 ))}
//                             </select>
//                             <button
//                                 type="button"
//                                 className={formStyles.addBtn}
//                                 onClick={addCampus}
//                                 disabled={isLoading || !campusDraft}
//                             >
//                                 <FiPlus /> Add
//                             </button>
//                         </div>
//                     </div>
//                 </div>

//                 {/* MAIN APS */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Main Stream APS Requirements
//                     </h2>
//                     <div className={formStyles.grid}>
//                         {[
//                             ["apsRequirement", "General APS"],
//                             ["apsRequirementMathematics", "Mathematics APS"],
//                             ["apsRequirementMathLit", "Math Literacy APS"],
//                             [
//                                 "apsRequirementTechnicalMath",
//                                 "Technical Maths APS",
//                             ],
//                         ].map(([field, label]) => (
//                             <div className={formStyles.fieldGroup} key={field}>
//                                 <label className={formStyles.label}>
//                                     {label}
//                                 </label>
//                                 <input
//                                     type="number"
//                                     min="0"
//                                     className={formStyles.input}
//                                     value={formData[field] ?? ""}
//                                     onChange={(e) =>
//                                         update(field, e.target.value)
//                                     }
//                                     disabled={isLoading}
//                                 />
//                             </div>
//                         ))}
//                     </div>
//                 </div>

//                                {/* LANGUAGE */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>Language Requirements</h2>
                    
//                     {/* Home Language */}
//                     <div className={formStyles.inlineRow}>
//                         <span className={formStyles.inlineLabel}>Home Language</span>
//                         <select 
//                             className={formStyles.input} 
//                             value={formData.homeLanguageRequirement.subjectId} 
//                             onChange={(e) => update("homeLanguageRequirement", { ...formData.homeLanguageRequirement, subjectId: e.target.value })} 
//                             disabled={isLoading}
//                         >
//                             <option value="">Not required</option>
//                             <option value="remaining-language">Any remaining language</option>
//                             {languageSubjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
//                         </select>
//                         <input 
//                             type="number" min="0" max="100" placeholder="Minimum %" 
//                             className={formStyles.input} 
//                             value={formData.homeLanguageRequirement.percentage ?? ""} 
//                             onChange={(e) => update("homeLanguageRequirement", { ...formData.homeLanguageRequirement, percentage: e.target.value })} 
//                             disabled={isLoading} 
//                         />
//                     </div>

//                     {/* Additional Language (First Additional) */}
//                     <div className={formStyles.inlineRow}>
//                         <span className={formStyles.inlineLabel}>Additional Language</span>
//                         <select 
//                             className={formStyles.input} 
//                             value={formData.additionalLanguageRequirement.subjectId} 
//                             onChange={(e) => update("additionalLanguageRequirement", { ...formData.additionalLanguageRequirement, subjectId: e.target.value })} 
//                             disabled={isLoading}
//                         >
//                             <option value="">Not required</option>
//                             <option value="remaining-language">Any remaining language</option>
//                             {languageSubjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
//                         </select>
//                         <input 
//                             type="number" min="0" max="100" placeholder="Minimum %" 
//                             className={formStyles.input} 
//                             value={formData.additionalLanguageRequirement.percentage ?? ""} 
//                             onChange={(e) => update("additionalLanguageRequirement", { ...formData.additionalLanguageRequirement, percentage: e.target.value })} 
//                             disabled={isLoading} 
//                         />
//                     </div>
                    
//                     {/* Other African Language requirements */}
//                     <h3 className={formStyles.subsectionTitle}>African Language Requirements</h3>
//                     <p className={formStyles.sectionHint}>e.g. “50% for any other African Language (excluding English and Afrikaans)”</p>
//                     <div className={formStyles.arrayField}>
//                         {formData.additionalLanguageRequirements.map((lr, idx) => (
//                             <div key={idx} className={formStyles.ruleCard}>
//                                 <div className={formStyles.ruleCardHeader}>
//                                     <span className={formStyles.ruleCardTitle}>African Language #{idx + 1}</span>
//                                     <button type="button" className={formStyles.removeBtn} onClick={() => removeLangReq(idx)} disabled={isLoading}><FiX /></button>
//                                 </div>
//                                 <div className={formStyles.inlineRow}>
//                                     <span className={formStyles.inlineLabel} style={{ minWidth: '100px' }}>Any African Language</span>
//                                     <input 
//                                         type="number" min="0" max="100" placeholder="Minimum %" 
//                                         className={formStyles.input} 
//                                         value={lr.percentage ?? ""} 
//                                         onChange={(e) => updateLangReq(idx, "percentage", e.target.value)} 
//                                         disabled={isLoading} 
//                                     />
//                                 </div>
//                             </div>
//                         ))}
//                         <button type="button" className={formStyles.addBtn} onClick={addLangReq} disabled={isLoading}>
//                             <FiPlus /> Add African language requirement
//                         </button>
//                     </div>
//                 </div>

//                 {/* CAREER & NOTES */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>Career Choices</h2>
//                     <div className={formStyles.arrayField}>
//                         {formData.careerChoices.map((c, i) => (
//                             <div key={i} className={formStyles.arrayItem}>
//                                 <div className={formStyles.arrayValue}>{c}</div>
//                                 <button
//                                     type="button"
//                                     className={formStyles.removeBtn}
//                                     onClick={() => removeCareer(i)}
//                                     disabled={isLoading}
//                                 >
//                                     <FiX />
//                                 </button>
//                             </div>
//                         ))}
//                         <div className={formStyles.arrayItem}>
//                             <input
//                                 className={formStyles.input}
//                                 value={careerDraft}
//                                 onChange={(e) => setCareerDraft(e.target.value)}
//                                 placeholder="Career option"
//                                 disabled={isLoading}
//                             />
//                             <button
//                                 type="button"
//                                 className={formStyles.addBtn}
//                                 onClick={addCareer}
//                                 disabled={isLoading || !careerDraft.trim()}
//                             >
//                                 <FiPlus /> Add
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>Notes</h2>
//                     <div className={formStyles.arrayField}>
//                         {formData.notes.map((n, i) => (
//                             <div key={i} className={formStyles.arrayItem}>
//                                 <div className={formStyles.arrayValue}>{n}</div>
//                                 <button
//                                     type="button"
//                                     className={formStyles.removeBtn}
//                                     onClick={() => removeNote(i)}
//                                     disabled={isLoading}
//                                 >
//                                     <FiX />
//                                 </button>
//                             </div>
//                         ))}
//                         <div className={formStyles.arrayItem}>
//                             <input
//                                 className={formStyles.input}
//                                 value={noteDraft}
//                                 onChange={(e) => setNoteDraft(e.target.value)}
//                                 placeholder="- Bullet point"
//                                 disabled={isLoading}
//                             />
//                             <button
//                                 type="button"
//                                 className={formStyles.addBtn}
//                                 onClick={addNote}
//                                 disabled={isLoading || !noteDraft.trim()}
//                             >
//                                 <FiPlus /> Add Note
//                             </button>
//                         </div>
//                     </div>
//                 </div>

//                 {/* SUBJECT AND */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Subject Requirements (AND logic)
//                     </h2>
//                     <div className={formStyles.arrayField}>
//                         {formData.subjectRequirements.map((req, i) => (
//                             <div key={i} className={formStyles.arrayItem}>
//                                 <select
//                                     className={formStyles.input}
//                                     value={req.subjectId}
//                                     onChange={(e) =>
//                                         updateSubjectReq(
//                                             i,
//                                             "subjectId",
//                                             e.target.value,
//                                         )
//                                     }
//                                     disabled={isLoading}
//                                 >
//                                     <option value="">
//                                         -- select subject --
//                                     </option>
//                                     <option value="remaining-subject">
//                                         Any remaining subject
//                                     </option>
//                                    {getAvailableSubjectsForAnd(i, req.subjectId).map((s) => (
//     <option key={s._id} value={s._id}>
//         {s.name}
//     </option>
// ))}
//                                 </select>
//                                 <input
//                                     type="number"
//                                     min="0"
//                                     max="100"
//                                     placeholder="%"
//                                     className={formStyles.input}
//                                     style={{ maxWidth: 110 }}
//                                     value={req.percentage}
//                                     onChange={(e) =>
//                                         updateSubjectReq(
//                                             i,
//                                             "percentage",
//                                             e.target.value,
//                                         )
//                                     }
//                                     disabled={isLoading}
//                                 />
//                                 <button
//                                     type="button"
//                                     className={formStyles.removeBtn}
//                                     onClick={() => removeSubjectReq(i)}
//                                     disabled={isLoading}
//                                 >
//                                     <FiX />
//                                 </button>
//                             </div>
//                         ))}
//                         <button
//                             type="button"
//                             className={formStyles.addBtn}
//                             onClick={addSubjectReq}
//                             disabled={isLoading}
//                         >
//                             <FiPlus /> Add Subject Requirement
//                         </button>
//                     </div>
//                 </div>

//                 {/* SUBJECT OR GROUPS */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Subject Requirement Groups (OR logic)
//                     </h2>
//                     {formData.subjectRequirementGroups.map((group, gIdx) => (
//                         <div key={gIdx} className={formStyles.orGroupCard}>
//                             <div className={formStyles.ruleCardHeader}>
//                                 <span className={formStyles.orGroupTitle}>
//                                     Group #{gIdx + 1}
//                                 </span>
//                                 <div
//                                     className={formStyles.inlineRow}
//                                     style={{ margin: 0 }}
//                                 >
//                                     <span className={formStyles.inlineLabel}>
//                                         Pick
//                                     </span>
//                                     <input
//                                         type="number"
//                                         min="1"
//                                         max={group.options.length || 1}
//                                         className={formStyles.input}
//                                         style={{ maxWidth: 80 }}
//                                         value={group.pick}
//                                         onChange={(e) =>
//                                             updateGroup(
//                                                 gIdx,
//                                                 "pick",
//                                                 e.target.value,
//                                             )
//                                         }
//                                         disabled={isLoading}
//                                     />
//                                     <span>of {group.options.length}</span>
//                                 </div>
//                             </div>
//                             <div className={formStyles.arrayField}>
//                                 {group.options.map((item, iIdx) => (
//                                     <div
//                                         key={iIdx}
//                                         className={formStyles.arrayItem}
//                                     >
//                                         <select
//                                             className={formStyles.input}
//                                             value={item.subjectId}
//                                             onChange={(e) =>
//                                                 updateGroupOption(
//                                                     gIdx,
//                                                     iIdx,
//                                                     "subjectId",
//                                                     e.target.value,
//                                                 )
//                                             }
//                                             disabled={isLoading}
//                                         >
//                                             <option value="">
//                                                 -- select subject --
//                                             </option>
//                                             <option value="remaining-subject">
//                                                 Any remaining subject
//                                             </option>
//                                             {getAvailableSubjectsForGroupOption(gIdx, iIdx, item.subjectId).map((s) => (
//     <option key={s._id} value={s._id}>
//         {s.name}
//     </option>
// ))}
//                                         </select>
//                                         <input
//                                             type="number"
//                                             min="0"
//                                             max="100"
//                                             placeholder="%"
//                                             className={formStyles.input}
//                                             style={{ maxWidth: 110 }}
//                                             value={item.percentage}
//                                             onChange={(e) =>
//                                                 updateGroupOption(
//                                                     gIdx,
//                                                     iIdx,
//                                                     "percentage",
//                                                     e.target.value,
//                                                 )
//                                             }
//                                             disabled={isLoading}
//                                         />
//                                         <button
//                                             type="button"
//                                             className={formStyles.removeBtn}
//                                             onClick={() =>
//                                                 removeGroupOption(gIdx, iIdx)
//                                             }
//                                             disabled={isLoading}
//                                         >
//                                             <FiX />
//                                         </button>
//                                     </div>
//                                 ))}
//                                 <button
//                                     type="button"
//                                     className={formStyles.addBtn}
//                                     onClick={() => addGroupOption(gIdx)}
//                                     disabled={isLoading}
//                                 >
//                                     <FiPlus /> Add option
//                                 </button>
//                             </div>
//                             {group.additionalSubjects ? (
//                                 <div className={formStyles.ruleCard}>
//                                     <div className={formStyles.ruleCardHeader}>
//                                         <span
//                                             className={formStyles.ruleCardTitle}
//                                         >
//                                             Tail: additional subjects
//                                         </span>
//                                         <button
//                                             type="button"
//                                             className={formStyles.removeBtn}
//                                             onClick={() =>
//                                                 toggleGroupTail(gIdx)
//                                             }
//                                             disabled={isLoading}
//                                         >
//                                             <FiX />
//                                         </button>
//                                     </div>
//                                     <div className={formStyles.grid}>
//                                         <div className={formStyles.fieldGroup}>
//                                             <label className={formStyles.label}>
//                                                 Number
//                                             </label>
//                                             <input
//                                                 type="number"
//                                                 min="1"
//                                                 className={formStyles.input}
//                                                 value={
//                                                     group.additionalSubjects
//                                                         .count ?? ""
//                                                 }
//                                                 onChange={(e) =>
//                                                     updateGroupTail(
//                                                         gIdx,
//                                                         "count",
//                                                         e.target.value,
//                                                     )
//                                                 }
//                                                 disabled={isLoading}
//                                             />
//                                         </div>
//                                         <div className={formStyles.fieldGroup}>
//                                             <label className={formStyles.label}>
//                                                 Total points
//                                             </label>
//                                             <input
//                                                 type="number"
//                                                 min="0"
//                                                 className={formStyles.input}
//                                                 value={
//                                                     group.additionalSubjects
//                                                         .totalPoints ?? ""
//                                                 }
//                                                 onChange={(e) =>
//                                                     updateGroupTail(
//                                                         gIdx,
//                                                         "totalPoints",
//                                                         e.target.value,
//                                                     )
//                                                 }
//                                                 disabled={isLoading}
//                                             />
//                                         </div>
//                                     </div>
//                                     <label
//                                         className={formStyles.checkboxLabel}
//                                         style={{ marginTop: "0.5rem" }}
//                                     >
//                                         <input
//                                             type="checkbox"
//                                             checked={
//                                                 !!group.additionalSubjects
//                                                     .includeLO
//                                             }
//                                             onChange={(e) =>
//                                                 updateGroupTail(
//                                                     gIdx,
//                                                     "includeLO",
//                                                     e.target.checked,
//                                                 )
//                                             }
//                                             disabled={isLoading}
//                                         />{" "}
//                                         Life Orientation counts
//                                     </label>
//                                 </div>
//                             ) : (
//                                 <button
//                                     type="button"
//                                     className={formStyles.addBtn}
//                                     onClick={() => toggleGroupTail(gIdx)}
//                                     disabled={isLoading}
//                                 >
//                                     <FiPlus /> Attach “additional subjects” tail
//                                 </button>
//                             )}
//                             <button
//                                 type="button"
//                                 className={formStyles.removeBtn}
//                                 onClick={() => removeGroup(gIdx)}
//                                 disabled={isLoading}
//                                 style={{ marginTop: "0.5rem" }}
//                             >
//                                 <FiX /> Remove Group
//                             </button>
//                         </div>
//                     ))}
//                     <button
//                         type="button"
//                         className={formStyles.addBtn}
//                         onClick={addGroup}
//                         disabled={isLoading}
//                     >
//                         <FiPlus /> Add Subject Group
//                     </button>
//                 </div>

//                 {/* STANDALONE ADDITIONAL SUBJECTS */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Additional Subjects (mandatory)
//                     </h2>
//                   {formData.additionalSubjectsRequirement &&
// !formData.additionalSubjectsRequirement.__removed ? (
//                         <div className={formStyles.ruleCard}>
//                             <div className={formStyles.grid}>
//                                 <div className={formStyles.fieldGroup}>
//                                     <label className={formStyles.label}>
//                                         Number of subjects
//                                     </label>
//                                     <input
//                                         type="number"
//                                         min="1"
//                                         className={formStyles.input}
//                                         value={
//                                             formData
//                                                 .additionalSubjectsRequirement
//                                                 .count ?? ""
//                                         }
//                                         onChange={(e) =>
//                                             updateAdditionalReq(
//                                                 "count",
//                                                 e.target.value,
//                                             )
//                                         }
//                                         disabled={isLoading}
//                                     />
//                                 </div>
//                                 <div className={formStyles.fieldGroup}>
//                                     <label className={formStyles.label}>
//                                         Total points required
//                                     </label>
//                                     <input
//                                         type="number"
//                                         min="0"
//                                         className={formStyles.input}
//                                         value={
//                                             formData
//                                                 .additionalSubjectsRequirement
//                                                 .totalPoints ?? ""
//                                         }
//                                         onChange={(e) =>
//                                             updateAdditionalReq(
//                                                 "totalPoints",
//                                                 e.target.value,
//                                             )
//                                         }
//                                         disabled={isLoading}
//                                     />
//                                 </div>
//                                 <div className={formStyles.fieldGroup}>
//                                     <label className={formStyles.label}>
//                                         Minimum % per subject
//                                     </label>
//                                     <input
//                                         type="number"
//                                         min="0"
//                                         max="100"
//                                         className={formStyles.input}
//                                         value={
//                                             formData
//                                                 .additionalSubjectsRequirement
//                                                 .minPercentage ?? ""
//                                         }
//                                         onChange={(e) =>
//                                             updateAdditionalReq(
//                                                 "minPercentage",
//                                                 e.target.value,
//                                             )
//                                         }
//                                         disabled={isLoading}
//                                     />
//                                 </div>
//                                 <div className={formStyles.fieldGroup}>
//                                     <label className={formStyles.label}>
//                                         Language rule
//                                     </label>
//                                     <select
//                                         className={formStyles.input}
//                                         value={
//                                             formData
//                                                 .additionalSubjectsRequirement
//                                                 .languageRule
//                                         }
//                                         onChange={(e) =>
//                                             updateAdditionalReq(
//                                                 "languageRule",
//                                                 e.target.value,
//                                             )
//                                         }
//                                         disabled={isLoading}
//                                     >
//                                         {LANGUAGE_RULE_OPTIONS.map((o) => (
//                                             <option
//                                                 key={o.value}
//                                                 value={o.value}
//                                             >
//                                                 {o.label}
//                                             </option>
//                                         ))}
//                                     </select>
//                                 </div>
//                             </div>
//                             <label
//                                 className={formStyles.checkboxLabel}
//                                 style={{ marginTop: "0.5rem" }}
//                             >
//                                 <input
//                                     type="checkbox"
//                                     checked={
//                                         !!formData.additionalSubjectsRequirement
//                                             .includeLO
//                                     }
//                                     onChange={(e) =>
//                                         updateAdditionalReq(
//                                             "includeLO",
//                                             e.target.checked,
//                                         )
//                                     }
//                                     disabled={isLoading}
//                                 />{" "}
//                                 Life Orientation counts
//                             </label>
//                             <button
//                                 type="button"
//                                 className={formStyles.removeBtn}
//                                 onClick={removeAdditionalReq}
//                                 disabled={isLoading}
//                                 style={{ marginTop: "0.75rem" }}
//                             >
//                                 <FiX /> Remove requirement
//                             </button>
//                         </div>
//                     ) : (
//                         <button
//                             type="button"
//                             className={formStyles.addBtn}
//                             onClick={addAdditionalReq}
//                             disabled={isLoading}
//                         >
//                             <FiPlus /> Add additional subjects requirement
//                         </button>
//                     )}
//                 </div>

//                 {/* PROGRAMME STREAMS */}
//                 <div className={formStyles.section}>
//                     <h2 className={formStyles.sectionTitle}>
//                         Programme Streams (Main / Extended)
//                     </h2>
//                     <div>
//                         {/* Extended Stream Card */}
//                         <div className={formStyles.ruleCard}>
//                             <div className={formStyles.ruleCardHeader}>
//                                 <span className={formStyles.ruleCardTitle}>
//                                     Extended stream
//                                 </span>
//                                 <label className={formStyles.checkboxLabel}>
//                                     <input
//                                         type="checkbox"
//                                         checked={formData.extendedStream.active}
//                                         onChange={toggleExtendedActive}
//                                         disabled={isLoading}
//                                     />{" "}
//                                     Active
//                                 </label>
//                             </div>
//                             {formData.extendedStream.active && (
//                                 <>
//                                     <div className={formStyles.grid}>
//                                         {[
//                                             ["general", "General APS"],
//                                             ["mathematics", "Maths APS"],
//                                             ["mathLit", "Maths Lit APS"],
//                                             [
//                                                 "technicalMath",
//                                                 "Technical Maths APS",
//                                             ],
//                                         ].map(([field, label]) => (
//                                             <div
//                                                 className={
//                                                     formStyles.fieldGroup
//                                                 }
//                                                 key={field}
//                                             >
//                                                 <label
//                                                     className={formStyles.label}
//                                                 >
//                                                     {label}
//                                                 </label>
//                                                 <input
//                                                     type="number"
//                                                     min="0"
//                                                     className={formStyles.input}
//                                                     value={
//                                                         formData.extendedStream
//                                                             .aps[field] ?? ""
//                                                     }
//                                                     onChange={(e) =>
//                                                         updateExtendedAps(
//                                                             field,
//                                                             e.target.value,
//                                                         )
//                                                     }
//                                                     disabled={isLoading}
//                                                 />
//                                             </div>
//                                         ))}
//                                     </div>
//                                     <div
//                                         className={formStyles.grid}
//                                         style={{ marginTop: "0.5rem" }}
//                                     >
//                                         <div className={formStyles.fieldGroup}>
//                                             <label className={formStyles.label}>
//                                                 Allow one level below in how
//                                                 many subjects
//                                             </label>
//                                             <input
//                                                 type="number"
//                                                 min="0"
//                                                 className={formStyles.input}
//                                                 value={
//                                                     formData.extendedStream
//                                                         .allowance ?? 1
//                                                 }
//                                                 onChange={(e) =>
//                                                     updateExtendedField(
//                                                         "allowance",
//                                                         e.target.value,
//                                                     )
//                                                 }
//                                                 disabled={isLoading}
//                                             />
//                                             <p className={formStyles.sectionHint} style={{ marginTop: "0.25rem" }}>
//     <strong>How many subjects can be dropped?</strong> If the main stream requires 50% in English, Maths, and Science, setting this to <strong>1</strong> means the student only needs to meet the lower requirement in <em>one</em> of those three subjects (they still need 50% in the other two).
// </p>
//                                         </div>
//                                         <div className={formStyles.fieldGroup}>
//                                             <label className={formStyles.label}>
//                                                 Levels below
//                                             </label>
//                                             <input
//                                                 type="number"
//                                                 min="1"
//                                                 className={formStyles.input}
//                                                 value={
//                                                     formData.extendedStream
//                                                         .levelsBelow ?? 1
//                                                 }
//                                                 onChange={(e) =>
//                                                     updateExtendedField(
//                                                         "levelsBelow",
//                                                         e.target.value,
//                                                     )
//                                                 }
//                                                 disabled={isLoading}
//                                             />
//                                             <p className={formStyles.sectionHint} style={{ marginTop: "0.25rem" }}>
//     <strong>How much lower can they go?</strong> NSC levels are 10% apart. Setting this to <strong>1</strong> means the allowed subject can be one level lower (e.g., dropping from 50% to 40%). Setting it to <strong>2</strong> would allow dropping to 30%.
// </p>
//                                         </div>
//                                     </div>
//                                      <p className={formStyles.sectionHint} style={{ marginTop: "0.5rem" }}>
//                                         <strong>Example:</strong> If main stream requires 50% in English, Maths, and Science, 
//                                         and you set <em>Allowance</em> to <strong>1</strong> and <em>Levels below</em> to <strong>1</strong>, 
//                                         the extended stream allows a student to get 40% (one level below) in <strong>any one</strong> 
//                                         of those three subjects, but they still need 50% in the other two.
//                                     </p>
//                                 </>
//                             )}
//                         </div>
//                     </div>
//                 </div>

//                 <div className={formStyles.actions}>
//                     <button
//                         type="button"
//                         className={formStyles.deleteBtn}
//                         onClick={handleDeleteCourse}
//                         disabled={isLoading || isDeleting}
//                     >
//                         <FiTrash2 />{" "}
//                         {isDeleting ? "Deleting..." : "Delete Course"}
//                     </button>
//                     <button
//                         type="submit"
//                         className={formStyles.submitBtn}
//                         disabled={isLoading || isDeleting}
//                     >
//                         {isLoading ? "Updating..." : "Update Course"}
//                     </button>
//                 </div>
//             </form>
//         </div>
//     );
// }

// export default function EditCourseSMUPage() {
//     return (
//         <Suspense
//             fallback={
//                 <div style={{ padding: "2rem", textAlign: "center" }}>
//                     Loading...
//                 </div>
//             }
//         >
//             <EditCourseSMUContent />
//         </Suspense>
//     );
// }
