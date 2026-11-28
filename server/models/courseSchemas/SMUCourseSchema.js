import mongoose from "mongoose";

// SMU schema trimmed to only include the allowed inputs for SMU admin forms.
const SMUCourseSchema = new mongoose.Schema(
    {
        courseName: { type: String, required: true, trim: true },
        courseCode: { type: String, required: true, trim: true },
        majoring: { type: String, trim: true },
        duration: { type: String, trim: true },
        methodOfStudy: {
            type: String,
            enum: ["Full-time", "Part-time", "Distance", "Online", "Hybrid"],
        },

        qualificationLevel: { type: String, trim: true },
        faculty: { type: String, trim: true },

        careerChoices: [{ type: String, trim: true }],
        notes: [{ type: String, trim: true }],

        // Only keep the main APS requirement (no per-math variants)
        apsRequirement: { type: Number },

        // Language requirements (optional). `subjectId` may be a specific
        // subject `_id` from the subjects collection or the string "all"
        // to indicate any language. `percentage` is the minimum percent
        // required for the selected language.

        secondLanguageRequirements: {
            subjectId: { type: String },
            percentage: { type: Number, min: 0, max: 100 },
        },

        // Language Requirements
        homeLanguageRequirement: {
            subjectId: { type: String },
            percentage: { type: Number, min: 0, max: 100 },
        },
        additionalLanguageRequirement: {
            subjectId: { type: String },
            percentage: { type: Number, min: 0, max: 100 },
        },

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
      // Inside your Schema definition:
additionalSubjectsRequirement: {
    count: { type: Number, min: 0, default: null },
    totalPoints: { type: Number, min: 0, default: null },
    minPercentage: { type: Number, min: 0, max: 100, default: null },
    includeLO: { type: Boolean, default: false },
    languageRule: {
        type: String,
        enum: ["none", "max1", "any"],
        default: "none",
    },
    __removed: { type: Boolean },
},
    },
    { timestamps: true, collection: "smu" },
);

SMUCourseSchema.index({ courseName: 1 });
SMUCourseSchema.index({ apsRequirement: 1 });

export default SMUCourseSchema;
