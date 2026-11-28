// =========================================================
// WSU course data helpers.
// - normalizeWSUCourse: Mongo doc -> form state (migrates old shapes)
// - buildWSUPayload:    form state -> POST/PUT payload
// Used by both add and edit so the two can never drift.
// =========================================================

export const CAMPUS_OPTIONS = [
    "Mthatha",
    "Butterworth",
    "Komani",
    "Buffalo city",
];

const CAMPUS_LOOKUP = CAMPUS_OPTIONS.reduce((acc, name) => {
    acc[name.toLowerCase()] = name;
    return acc;
}, {});

export function canonicalCampus(value) {
    if (!value) return null;
    const key = String(value).trim().toLowerCase();
    return CAMPUS_LOOKUP[key] || null;
}

export function splitCampuses(saved) {
    const known = [];
    const unknown = [];
    (Array.isArray(saved) ? saved : []).forEach((value) => {
        const canonical = canonicalCampus(value);
        if (canonical) {
            if (!known.includes(canonical)) known.push(canonical);
        } else if (value && String(value).trim()) {
            const trimmed = String(value).trim();
            if (!unknown.includes(trimmed)) unknown.push(trimmed);
        }
    });
    return { known, unknown };
}

const toStr = (v) => (v === 0 || v ? String(v) : "");
const int = (v) =>
    v === "" || v === null || v === undefined ? undefined : Number(v);

// ---- factory helpers used by the add form ----
export const emptyRequirement = () => ({ subjectId: "", percentage: "" });

export const emptyAdditionalSubjects = () => ({
   count: 2,
    totalPoints: "",
    minPercentage: "", // <--- Removed the hardcoded 40
    includeLO: false,
    languageRule: "max1", // You can change this to "none" if you prefer a cleaner default
});

export const emptyGroup = () => ({
    pick: 1,
    options: [{ subjectId: "", percentage: "" }],
    additionalSubjects: null,
});

export const defaultWSUData = {
    courseName: "",
    courseCode: "",
    majoring: "",
    duration: "",
    methodOfStudy: "Full-time",
    campuses: [],
    legacyCampuses: [],
    careerChoices: [],
    notes: [],
    faculty: "",
    qualificationLevel: "",

    // Main stream APS
    apsRequirement: "",
    apsRequirementMathematics: "",
    apsRequirementMathLit: "",
    apsRequirementTechnicalMath: "",

    // Language Requirements
   homeLanguageRequirement: { subjectId: "", percentage: "" },
    additionalLanguageRequirement: { subjectId: "", percentage: "" },
    additionalLanguageRequirements: [], 

    subjectRequirements: [],
    subjectRequirementGroups: [],
    additionalSubjectsRequirement: null,

    // Streams configuration (Extended stream only)
    extendedStream: {
        active: false,
        allowance: 1,
        levelsBelow: 1,
        aps: {
            general: "",
            mathematics: "",
            mathLit: "",
            technicalMath: "",
        },
    },
};

// ---- normalizers for individual pieces ----
function normalizeRequirementItem(item) {
    return {
        subjectId: item?.subjectId || "",
        percentage: toStr(item?.percentage),
    };
}

function normalizeAdditionalSubjects(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (!raw.count && !raw.totalPoints) return null;
    return {
          count: raw.count ?? 2,
        totalPoints: toStr(raw.totalPoints),
        minPercentage: toStr(raw.minPercentage ?? ""), // <--- Defaults to empty string instead of 40
        includeLO: Boolean(raw.includeLO),
        languageRule: raw.languageRule || "none",
    };
}

function normalizeGroup(raw) {
    // Old shape: plain array of { subjectId, percentage }
    if (Array.isArray(raw)) {
        return {
            pick: 1,
            options: raw.map(normalizeRequirementItem),
            additionalSubjects: null,
        };
    }
    // New shape
    return {
        pick: raw?.pick ?? 1,
        options:
            Array.isArray(raw?.options) && raw.options.length
                ? raw.options.map(normalizeRequirementItem)
                : [{ subjectId: "", percentage: "" }],
        additionalSubjects: normalizeAdditionalSubjects(
            raw?.additionalSubjects,
        ),
    };
}

function normalizeLanguageRequirement(item, index) {
    return {
        kind: item?.kind || (index === 0 ? "english" : "african"),
        subjectId: item?.subjectId || "",
        percentage: toStr(item?.percentage),
    };
}

// ---- main normalizer ----
export function normalizeWSUCourse(initial) {
   const data = { ...defaultWSUData, ...(initial || {}) };
    const { known, unknown } = splitCampuses(data.campuses);

    // --- language requirements ---
     // Map the array items. If an old doc is missing `kind`, default to "african" since 
    // that's what the UI now enforces for this section.
    let otherLangReqs = [];
    if (Array.isArray(data.additionalLanguageRequirements)) {
        otherLangReqs = data.additionalLanguageRequirements.map((item) => ({
            kind: item.kind || "african",
            subjectId: item.subjectId || "",
            percentage: toStr(item.percentage),
        }));
    }

    // --- subject requirement groups ---
    const groups = Array.isArray(data.subjectRequirementGroups)
        ? data.subjectRequirementGroups.map(normalizeGroup)
        : [];

   
       // --- standalone additional subjects requirement ---
    let additionalSubjectsRequirement = normalizeAdditionalSubjects(
        data.additionalSubjectsRequirement,
    );
    
    // If the user explicitly removed the requirement in the new UI, do not fallback
    if (data.additionalSubjectsRequirement?.__removed) {
        additionalSubjectsRequirement = null;
    } else if (
        !additionalSubjectsRequirement &&
        (data.numAdditionalSubjects || data.totalApsForAdditionalSubjects)
    ) {
        // Fallback for older docs that never used the new UI
        additionalSubjectsRequirement = {
            count: data.numAdditionalSubjects || 2,
            totalPoints: toStr(data.totalApsForAdditionalSubjects),
            minPercentage: "",
            includeLO: Boolean(data.allowLifeOrientation),
            languageRule: "none",
        };
    }

    // --- streams migration ---
    let extendedStream = { ...defaultWSUData.extendedStream };
    if (data.streams?.extended) {
        extendedStream = {
            active: Boolean(data.streams.extended.active),
            allowance: data.streams.extended.allowance ?? 1,
            levelsBelow: data.streams.extended.levelsBelow ?? 1,
            aps: {
                general: toStr(
                    data.streams.extended.aps?.general ||
                        data.apsRequirementExtended,
                ),
                mathematics: toStr(
                    data.streams.extended.aps?.mathematics ||
                        data.apsRequirementExtendedMathematics,
                ),
                mathLit: toStr(
                    data.streams.extended.aps?.mathLit ||
                        data.apsRequirementExtendedMathLit,
                ),
                technicalMath: toStr(
                    data.streams.extended.aps?.technicalMath ||
                        data.apsRequirementExtendedTechnicalMath,
                ),
            },
        };
    } else if (data.hasExtended) {
        extendedStream = {
            active: true,
            allowance: 1,
            levelsBelow: 1,
            aps: {
                general: toStr(data.apsRequirementExtended),
                mathematics: toStr(data.apsRequirementExtendedMathematics),
                mathLit: toStr(data.apsRequirementExtendedMathLit),
                technicalMath: toStr(data.apsRequirementExtendedTechnicalMath),
            },
        };
    }

    return {
        ...data,
        majoring:
            typeof data.majoring === "string"
                ? data.majoring
                : data.majoring?.[0] || "",
        campuses: known,
        legacyCampuses: unknown,
        careerChoices: Array.isArray(data.careerChoices)
            ? data.careerChoices.filter((c) => typeof c === "string")
            : [],
        notes: Array.isArray(data.notes) ? data.notes : [],
        subjectRequirements: Array.isArray(data.subjectRequirements)
            ? data.subjectRequirements.map(normalizeRequirementItem)
            : [],
        subjectRequirementGroups: groups,
        additionalSubjectsRequirement,
        extendedStream,

        // Main APS (flattened for DB)
        apsRequirement: toStr(
            data.apsRequirement || data.streams?.main?.aps?.general,
        ),
        apsRequirementMathematics: toStr(
            data.apsRequirementMathematics ||
                data.streams?.main?.aps?.mathematics,
        ),
        apsRequirementMathLit: toStr(
            data.apsRequirementMathLit || data.streams?.main?.aps?.mathLit,
        ),
        apsRequirementTechnicalMath: toStr(
            data.apsRequirementTechnicalMath ||
                data.streams?.main?.aps?.technicalMath,
        ),

       homeLanguageRequirement: {
            subjectId: data.homeLanguageRequirement?.subjectId === "all" ? "" : (data.homeLanguageRequirement?.subjectId || ""),
            percentage: toStr(data.homeLanguageRequirement?.percentage),
        },
        additionalLanguageRequirement: {
            subjectId: data.additionalLanguageRequirement?.subjectId === "all" ? "" : (data.additionalLanguageRequirement?.subjectId || ""),
            percentage: toStr(data.additionalLanguageRequirement?.percentage),
        },
        additionalLanguageRequirements: otherLangReqs,
    };

}

// ---- payload builder ----
export function buildWSUPayload(form) {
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

    const cleanGroup = (group) => {
        const options = cleanSubjects(group?.options);
        if (!options.length) return null;
        const adj = group.additionalSubjects;
        return {
            pick: Number(group.pick) || 1,
            options,
            additionalSubjects:
                adj && (adj.count || adj.totalPoints)
                    ? {
                          count: adj.count ? Number(adj.count) : undefined,
                          totalPoints:
                              adj.totalPoints !== "" && adj.totalPoints != null
                                  ? Number(adj.totalPoints)
                                  : undefined,
                          minPercentage:
                              adj.minPercentage !== "" &&
                              adj.minPercentage != null
                                  ? Number(adj.minPercentage)
                                  : undefined,
                          includeLO: Boolean(adj.includeLO),
                          languageRule: adj.languageRule || "max1",
                      }
                    : undefined,
        };
    };

        const cleanAdditional = (raw) => {
        if (!raw) return undefined;
        if (raw.__removed) return { __removed: true }; // <--- Save the removal flag
        
        if (!raw.count && !raw.totalPoints) return undefined;
        return {
            count: raw.count ? Number(raw.count) : undefined,
            totalPoints:
                raw.totalPoints !== "" && raw.totalPoints != null
                    ? Number(raw.totalPoints)
                    : undefined,
            minPercentage:
                raw.minPercentage !== "" && raw.minPercentage != null
                    ? Number(raw.minPercentage)
                    : undefined,
            includeLO: Boolean(raw.includeLO),
            languageRule: raw.languageRule || "none", // Defaulting to none
        };
    };

    const cleanLangReq = (raw) => {
        if (!raw) return undefined;
        // Empty means we don't save the object at all
        if (!raw.percentage && !raw.subjectId) return undefined;

        return {
            subjectId: raw.subjectId || undefined,
            percentage:
                raw.percentage !== "" && raw.percentage != null
                    ? Number(raw.percentage)
                    : undefined,
        };
    };

    return {
        courseName: (form.courseName || "").trim(),
        courseCode: (form.courseCode || "").trim(),
        majoring: (form.majoring || "").trim(),
        duration: form.duration || "",
        methodOfStudy: form.methodOfStudy || "Full-time",
        campuses: [
            ...(form.campuses || []),
            ...(form.legacyCampuses || []),
        ].filter(Boolean),
        careerChoices: (form.careerChoices || []).filter((c) => c?.trim()),
        notes: (form.notes || []).filter((n) => n?.trim()),
        faculty: form.faculty || "",
        qualificationLevel: form.qualificationLevel || "",

        apsRequirement: int(form.apsRequirement),
        apsRequirementMathematics: int(form.apsRequirementMathematics),
        apsRequirementMathLit: int(form.apsRequirementMathLit),
        apsRequirementTechnicalMath: int(form.apsRequirementTechnicalMath),

        homeLanguageRequirement: cleanLangReq(form.homeLanguageRequirement),
        additionalLanguageRequirement: cleanLangReq(form.additionalLanguageRequirement),
        additionalLanguageRequirements: (form.additionalLanguageRequirements || [])
            .map((req) => {
                if (!req.percentage && !req.subjectId) return undefined;
                return {
                    kind: req.kind || "african", // defaults to african
                    subjectId: req.subjectId || undefined,
                    percentage: req.percentage !== "" && req.percentage != null ? Number(req.percentage) : undefined,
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

        streams: {
            main: { active: true },
            extended: {
                active: Boolean(form.extendedStream.active),
                allowance: form.extendedStream.active
                    ? Number(form.extendedStream.allowance ?? 1)
                    : undefined,
                levelsBelow: form.extendedStream.active
                    ? Number(form.extendedStream.levelsBelow ?? 1)
                    : undefined,
            },
        },
    };
}
