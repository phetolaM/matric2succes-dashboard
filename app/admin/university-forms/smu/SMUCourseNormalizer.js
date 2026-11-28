// To set up a new university:
//   1. Edit section 1 (code, name, campuses, faculties).
//   2. Only if this university needs something special, edit section 2.
//   3. Leave section 3 alone.
//
// The edit form uses normalizeCourse (database -> form).
// Both forms use buildCoursePayload (form -> database).
// =========================================================

/* =========================================================
   1. UNIVERSITY SETTINGS  (edit these for every university)
   ========================================================= */

// Must match the key in models/courseSchemas/index.js and the collection name
export const UNIVERSITY_CODE = "smu";
export const UNIVERSITY_NAME = "Sefako Makgatho Health Sciences University";

export const FACULTY_OPTIONS = [
    "School of Medicine",
    "School of Dentistry",
    "School of Pharmacy",
    "School of Health Care Sciences",
    "School of Science and Technology",
];

/* =========================================================
   2. UNIVERSITY-SPECIFIC RULES  (edit only when needed)
   ========================================================= */

// Extra form fields and their starting values, e.g. { facultyCode: "" }
// Render the input in the add/edit pages and it will be saved
// automatically if you also add the field in extendPayload below.
const EXTRA_DEFAULTS = {};

// Converts OLD database shapes into the current shape.
// Runs before an existing course is loaded into the edit form.
// Leave as is unless this university has courses saved in an old format.
function migrateLegacyCourse(doc) {
    const data = { ...doc };

    // 1. OR groups used to be a plain array of { subjectId, percentage }
    if (Array.isArray(data.subjectRequirementGroups)) {
        data.subjectRequirementGroups = data.subjectRequirementGroups.map(
            (group) =>
                Array.isArray(group)
                    ? { pick: 1, options: group, additionalSubjects: null }
                    : group,
        );
    }

    // 2. Main APS used to live under streams.main.aps
    const mainAps = data.streams?.main?.aps || {};
    data.apsRequirement = data.apsRequirement || mainAps.general;

    // 4. Additional subjects used to be numAdditionalSubjects +
    //    totalApsForAdditionalSubjects (+ allowLifeOrientation).
    //    Skipped when the requirement was removed on purpose (__removed).
    const additional = data.additionalSubjectsRequirement;
    if (!additional?.__removed) {
        const hasCurrentShape =
            additional && (additional.count || additional.totalPoints);
        if (
            !hasCurrentShape &&
            (data.numAdditionalSubjects || data.totalApsForAdditionalSubjects)
        ) {
            data.additionalSubjectsRequirement = {
                count: data.numAdditionalSubjects || 2,
                totalPoints: data.totalApsForAdditionalSubjects,
                minPercentage: "",
                includeLO: Boolean(data.allowLifeOrientation),
                languageRule: "none",
            };
        }
    }

    // 5. The language dropdowns used to save "all" for "Any subject"
    ["homeLanguageRequirement", "additionalLanguageRequirement"].forEach(
        (key) => {
            if (data[key]?.subjectId === "all") {
                data[key] = { ...data[key], subjectId: "" };
            }
        },
    );

    return data;
}

// Adjust the form state after a course is loaded.
// form = the form state, doc = the (migrated) database document.
function extendNormalizedForm(form, doc) {
    return form;
}

// Add or change fields in the data sent to the API on save.
function extendPayload(payload, form) {
    return payload;
}

// Add extra validation errors, e.g. errors.facultyCode = "Required"
function extendValidation(form, errors) {
    return errors;
}

/* =========================================================
   3. SHARED LOGIC  (normally you do not edit below this line)
   ========================================================= */

export const DURATION_OPTIONS = [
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

export const METHOD_OPTIONS = [
    "Full-time",
    "Part-time",
    "Distance",
    "Online",
    "Hybrid",
];

export const LEVEL_OPTIONS = [
    "Higher Certificate",
    "Diploma",
    "Bachelors Degree",
];

export const LANGUAGE_RULE_OPTIONS = [
    { value: "none", label: "No language subjects" },
    { value: "max1", label: "Maximum of one language" },
    { value: "any", label: "Any number of languages" },
];

const toStr = (v) => (v === 0 || v ? String(v) : "");

// "FACULTY OF EDUCATION" -> "Faculty Of Education"
export const formatLabel = (str) =>
    String(str || "")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());

// ---------- factories used by the forms ----------
export const emptyRequirement = () => ({ subjectId: "", percentage: "" });

export const emptyAdditionalSubjects = () => ({
    count: 2,
    totalPoints: "",
    minPercentage: "",
    includeLO: false,
    languageRule: "max1",
});

export const emptyGroup = () => ({
    pick: 1,
    options: [emptyRequirement()],
    additionalSubjects: null,
});

// A fresh object every time so forms never share arrays
export const defaultCourseData = () => ({
    courseName: "",
    courseCode: "",
    majoring: "",
    duration: "",
    methodOfStudy: "Full-time",

    careerChoices: [],
    notes: [],
    faculty: "",
    qualificationLevel: "",

    // Main stream APS
    apsRequirement: "",

    // Language requirements
    homeLanguageRequirement: { subjectId: "", percentage: "" },
    additionalLanguageRequirement: { subjectId: "", percentage: "" },
    secondLanguageRequirements: [],

    subjectRequirements: [],
    subjectRequirementGroups: [],
    additionalSubjectsRequirement: null,

    ...EXTRA_DEFAULTS,
});

// ---------- subject dropdown filters ----------
// "Any remaining subject" can be used any number of times.
const isRealSubject = (id) => id && id !== "remaining-subject";

// Subject Requirements (AND): hide subjects used in other AND rows or any OR group
export function availableSubjectsForAnd(formData, subjects, rowIdx, currentId) {
    const usedInOtherRows = formData.subjectRequirements
        .filter((_, i) => i !== rowIdx)
        .map((r) => r.subjectId);
    const usedInGroups = formData.subjectRequirementGroups.flatMap((g) =>
        g.options.map((o) => o.subjectId),
    );
    const blocked = new Set(
        [...usedInOtherRows, ...usedInGroups].filter(isRealSubject),
    );
    return subjects.filter((s) => s._id === currentId || !blocked.has(s._id));
}

// OR group option: hide subjects used in the AND list or elsewhere in the same group
export function availableSubjectsForGroupOption(
    formData,
    subjects,
    gIdx,
    optIdx,
    currentId,
) {
    const usedInAnd = formData.subjectRequirements.map((r) => r.subjectId);
    const usedInSameGroup = formData.subjectRequirementGroups[gIdx].options
        .filter((_, i) => i !== optIdx)
        .map((o) => o.subjectId);
    const blocked = new Set(
        [...usedInAnd, ...usedInSameGroup].filter(isRealSubject),
    );
    return subjects.filter((s) => s._id === currentId || !blocked.has(s._id));
}

// ---------- pieces of the database shape -> form shape ----------
const normalizeRequirementItem = (item) => ({
    subjectId: item?.subjectId || "",
    percentage: toStr(item?.percentage),
});

function normalizeAdditionalSubjects(raw) {
    // __removed is a marker saved when the requirement was removed on purpose
    if (!raw || typeof raw !== "object" || raw.__removed) return null;
    if (!raw.count && !raw.totalPoints) return null;
    return {
        count: raw.count ?? 2,
        totalPoints: toStr(raw.totalPoints),
        minPercentage: toStr(raw.minPercentage ?? ""),
        includeLO: Boolean(raw.includeLO),
        languageRule: raw.languageRule || "none",
    };
}

function normalizeGroup(raw) {
    return {
        pick: raw?.pick ?? 1,
        options:
            Array.isArray(raw?.options) && raw.options.length
                ? raw.options.map(normalizeRequirementItem)
                : [emptyRequirement()],
        additionalSubjects: normalizeAdditionalSubjects(
            raw?.additionalSubjects,
        ),
    };
}

const normalizeLangReq = (raw) => ({
    subjectId: raw?.subjectId || "",
    percentage: toStr(raw?.percentage),
});

// ---------- database document -> form state (edit page) ----------
export function normalizeCourse(initial) {
    const migrated = migrateLegacyCourse({ ...(initial || {}) });
    const data = { ...defaultCourseData(), ...migrated };

    const form = {
        ...data,
        majoring:
            typeof data.majoring === "string"
                ? data.majoring
                : data.majoring?.[0] || "",
        careerChoices: Array.isArray(data.careerChoices)
            ? data.careerChoices.filter((c) => typeof c === "string")
            : [],
        notes: Array.isArray(data.notes) ? data.notes : [],

        apsRequirement: toStr(data.apsRequirement),

        homeLanguageRequirement: normalizeLangReq(data.homeLanguageRequirement),
        additionalLanguageRequirement: normalizeLangReq(
            data.additionalLanguageRequirement,
        ),
        secondLanguageRequirements: Array.isArray(
            data.secondLanguageRequirements,
        )
            ? data.secondLanguageRequirements.map((item) => ({
                  kind: item.kind || "Second Language",
                  ...normalizeLangReq(item),
              }))
            : [],

        subjectRequirements: Array.isArray(data.subjectRequirements)
            ? data.subjectRequirements.map(normalizeRequirementItem)
            : [],
        subjectRequirementGroups: Array.isArray(data.subjectRequirementGroups)
            ? data.subjectRequirementGroups.map(normalizeGroup)
            : [],
        additionalSubjectsRequirement: normalizeAdditionalSubjects(
            data.additionalSubjectsRequirement,
        ),
    };

    return extendNormalizedForm(form, data);
}

// ---------- form state -> payload (add and edit pages) ----------
// Pass { isEdit: true } from the edit page. When editing, an emptied field
// must be sent as null, because an omitted field leaves the OLD value in the
// database (the controller does Object.assign on the saved course).
export function buildCoursePayload(form, { isEdit = false } = {}) {
    const blank = isEdit ? null : undefined;
    const num = (v) =>
        v === "" || v === null || v === undefined ? blank : Number(v);

    const cleanSubjects = (list) =>
        (Array.isArray(list) ? list : [])
            .filter((item) => item.subjectId)
            .map((item) => ({
                subjectId: item.subjectId,
                percentage:
                    item.percentage === "" || item.percentage == null
                        ? undefined
                        : Number(item.percentage),
            }))
            .filter((item) => item.percentage !== undefined);

    const cleanTail = (adj, fallbackRule) =>
        adj && (adj.count || adj.totalPoints)
            ? {
                  count: adj.count ? Number(adj.count) : undefined,
                  totalPoints:
                      adj.totalPoints !== "" && adj.totalPoints != null
                          ? Number(adj.totalPoints)
                          : undefined,
                  minPercentage:
                      adj.minPercentage !== "" && adj.minPercentage != null
                          ? Number(adj.minPercentage)
                          : undefined,
                  includeLO: Boolean(adj.includeLO),
                  languageRule: adj.languageRule || fallbackRule,
              }
            : undefined;

    const cleanGroup = (group) => {
        const options = cleanSubjects(group?.options);
        if (!options.length) return null;
        return {
            pick: Number(group.pick) || 1,
            options,
            additionalSubjects: cleanTail(group.additionalSubjects, "max1"),
        };
    };

    const EMPTY_ADDITIONAL_SUBJECTS = {
        count: null,
        totalPoints: null,
        minPercentage: null,
        includeLO: false,
        languageRule: "none",
    };

    const cleanAdditional = (raw) => {
        if (!raw) return { ...EMPTY_ADDITIONAL_SUBJECTS };
        if (raw.__removed) return { __removed: true };

        const cleaned = cleanTail(raw, "none");
        return cleaned ? cleaned : { ...EMPTY_ADDITIONAL_SUBJECTS };
    };

    const cleanLangReq = (raw) => {
        if (!raw || (!raw.percentage && !raw.subjectId)) {
            return isEdit ? { subjectId: null, percentage: null } : undefined;
        }
        return {
            subjectId: raw.subjectId || undefined,
            percentage:
                raw.percentage !== "" && raw.percentage != null
                    ? Number(raw.percentage)
                    : undefined,
        };
    };

    const ext = form.extendedStream;

    const payload = {
        courseName: (form.courseName || "").trim(),
        courseCode: (form.courseCode || "").trim(),
        majoring: (form.majoring || "").trim(),
        duration: form.duration || "",
        methodOfStudy: form.methodOfStudy || "Full-time",
        careerChoices: (form.careerChoices || []).filter((c) => c?.trim()),
        notes: (form.notes || []).filter((n) => n?.trim()),
        faculty: form.faculty || "",
        qualificationLevel: form.qualificationLevel || "",

        apsRequirement: num(form.apsRequirement),

        homeLanguageRequirement: cleanLangReq(form.homeLanguageRequirement),
        additionalLanguageRequirement: cleanLangReq(
            form.additionalLanguageRequirement,
        ),
        secondLanguageRequirements: (form.secondLanguageRequirements || [])
            .map((req) => {
                if (!req.percentage && !req.subjectId) return undefined;
                return {
                    kind: req.kind || "Second Language",
                    subjectId: req.subjectId || undefined,
                    percentage:
                        req.percentage !== "" && req.percentage != null
                            ? Number(req.percentage)
                            : undefined,
                };
            })
            .filter(Boolean),

        subjectRequirements: cleanSubjects(form.subjectRequirements),
        subjectRequirementGroups: (form.subjectRequirementGroups || [])
            .map(cleanGroup)
            .filter(Boolean),
        additionalSubjectsRequirement: cleanAdditional(
            form.additionalSubjectsRequirement,
        ),
    };

    return extendPayload(payload, form);
}

// ---------- validation (returns an errors object) ----------
export function validateCourse(form) {
    const errors = {};
    if (!form.courseName.trim()) errors.courseName = "Course name is required";
    if (!form.courseCode.trim()) errors.courseCode = "Course code is required";
    return extendValidation(form, errors);
}
