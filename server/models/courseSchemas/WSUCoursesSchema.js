import mongoose from "mongoose";

const WSUCourseSchema = new mongoose.Schema(
    {
        courseName: { type: String, required: true, trim: true },
        courseCode: { type: String, required: true, trim: true },
        majoring: { type: String, trim: true },
        duration: { type: String, trim: true },
        methodOfStudy: {
            type: String,
            enum: ["Full-time", "Part-time", "Distance", "Online", "Hybrid"],
        },
        campuses: [{ type: String, trim: true }],
        qualificationLevel: { type: String, trim: true },
        faculty: { type: String, trim: true },

        careerChoices: [{ type: String, trim: true }],
        notes: [{ type: String, trim: true }],

        // Main stream APS
        apsRequirement: { type: Number },
        apsRequirementMathematics: { type: Number },
        apsRequirementMathLit: { type: Number },
        apsRequirementTechnicalMath: { type: Number },

        // Language Requirements
        homeLanguageRequirement: {
            subjectId: { type: String },
            percentage: { type: Number, min: 0, max: 100 },
        },
        additionalLanguageRequirement: {
            subjectId: { type: String },
            percentage: { type: Number, min: 0, max: 100 },
        },
        // For the "Other language requirements" (e.g. any other African Language)
        additionalLanguageRequirements: [
            {
                kind: {
                    type: String,
                    enum: ["english", "african", "specific", "any"],
                },
                subjectId: { type: String },
                percentage: { type: Number, min: 0, max: 100 },
            },
        ],

        // Subject Requirements
        subjectRequirements: [
            {
                subjectId: { type: String, required: true },
                percentage: { type: Number, required: true, min: 0, max: 100 },
            },
        ],

        // Subject Requirement Groups (OR logic)
        subjectRequirementGroups: [
            {
                pick: { type: Number, default: 1 },
                options: [
                    {
                        subjectId: { type: String, required: true },
                        percentage: {
                            type: Number,
                            required: true,
                            min: 0,
                            max: 100,
                        },
                    },
                ],
                additionalSubjects: {
                    count: { type: Number, min: 0 },
                    totalPoints: { type: Number, min: 0 },
                    minPercentage: { type: Number, min: 0, max: 100 },
                    includeLO: { type: Boolean, default: false },
                    languageRule: {
                        type: String,
                        enum: ["none", "max1", "any"],
                        default: "max1",
                    },
                },
            },
        ],

        // Standalone “any N additional subjects totalling X points”
        additionalSubjectsRequirement: {
            count: { type: Number, min: 0 },
            totalPoints: { type: Number, min: 0 },
            minPercentage: { type: Number, min: 0, max: 100 },
            includeLO: { type: Boolean, default: false },
            languageRule: {
                type: String,
                enum: ["none", "max1", "any"],
                default: "none",
            },
            __removed: { type: Boolean }, // <--- Add this
        },

        // Streams configuration (APS and Requirements are stored in the top-level fields)
        streams: {
            main: {
                active: { type: Boolean, default: true },
            },
            extended: {
                active: { type: Boolean, default: false },
                allowance: { type: Number, default: 1 },
                levelsBelow: { type: Number, default: 1 },
                allowanceSubjects: [{ type: String }],
                aps: {
                    general: { type: Number },
                    mathematics: { type: Number },
                    mathLit: { type: Number },
                    technicalMath: { type: Number },
                },
            },
        },
    },
    {
        timestamps: true,
        collection: "wsu",
    },
);

WSUCourseSchema.index({ courseName: 1 });
WSUCourseSchema.index({ courseCode: 1 });
WSUCourseSchema.index({ apsRequirement: 1 });

export default WSUCourseSchema;
