import mongoose from "mongoose";

const LanguageRequirementSchema = new mongoose.Schema(
    {
        subjectId: { type: String, required: false },
        percentage: { type: Number, required: false },
    },
    { _id: false },
);

const SubjectRequirementSchema = new mongoose.Schema(
    {
        subjectId: { type: String, required: true },
        percentage: { type: Number, required: false },
    },
    { _id: false },
);

const AdditionalRequirementSchema = new mongoose.Schema(
    {
        count: { type: Number, required: true },
        level: { type: Number, required: true },
        note: { type: String, required: false },
    },
    { _id: false },
);

const NWUCourseSchema = new mongoose.Schema(
    {
        courseName: { type: String, required: true, trim: true },
      
        majoring: { type: [String], default: [] },
        campuses: {
            type: [
                {
                    name: { type: String, required: true, trim: true },
                    languages: { type: [String], default: [] },
                    minLanguagePercentage: { type: Number, min: 0, max: 100 },
                },
            ],
            default: [],
        },
        faculty: { type: String, trim: true },
        qualificationLevel: { type: String, trim: true },
        duration: { type: String, trim: true },
        methodOfStudy: { type: String, trim: true },
        notes: { type: [String], default: [] },
        apsRequirement: { type: Number },
        languageRequirements: {
            type: [
                {
                    subjectId: { type: String },
                    homeLanguageSubjects: { type: [String], default: [] },
                    additionalLanguageSubjects: { type: [String], default: [] },
                    homeLanguagePercentage: { type: Number, min: 0, max: 100 },
                    additionalLanguagePercentage: {
                        type: Number,
                        min: 0,
                        max: 100,
                    },
                },
            ],
            default: [],
        },
        // When both home and additional language requirements are present,
        // this operator controls whether the admin intended BOTH to be
        // required (default) or EITHER (home OR additional) to be met.
        languageRequirementOperator: {
            type: String,
            enum: ["either", "both"],
            default: "both",
        },
        languageRequirementRules: {
            type: [
                {
                    operator: {
                        type: String,
                        enum: ["either", "both"],
                        default: "either",
                    },
                    conditions: [
                        {
                            subjectId: { type: String, required: true },
                            role: {
                                type: String,
                                enum: ["home", "additional", "either", "both"],
                                default: "either",
                            },
                            subjectOnly: { type: Boolean, default: false },
                            percentage: { type: Number, min: 0, max: 100 },
                            homeLanguagePercentage: {
                                type: Number,
                                min: 0,
                                max: 100,
                            },
                            additionalLanguagePercentage: {
                                type: Number,
                                min: 0,
                                max: 100,
                            },
                        },
                    ],
                },
            ],
            default: [],
        },
        subjectRequirements: {
            type: [
                {
                    subjectId: { type: String, required: true },
                    percentage: { type: Number, min: 0, max: 100 },
                },
            ],
            default: [],
        },
        subjectRequirementGroups: {
            type: [
                [
                    {
                        subjectId: { type: String, required: true },
                        percentage: { type: Number, min: 0, max: 100 },
                    },
                ],
            ],
            default: [],
        },
        // Subject combination groups: outer array is OR, inner arrays are
        // combinations that must ALL be met (AND).
        subjectCombinationGroups: {
            type: [
                [
                    {
                        subjectId: { type: String, required: true },
                        percentage: { type: Number, min: 0, max: 100 },
                    },
                ],
            ],
            default: [],
        },
    },
    { timestamps: true, collection: "nwu" },
);

NWUCourseSchema.index({ courseName: 1 });
NWUCourseSchema.index({ apsRequirement: 1 });

export default NWUCourseSchema;
