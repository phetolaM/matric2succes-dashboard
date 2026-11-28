import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
    {
        type: { type: String },
        storagePath: { type: String },
        originalName: { type: String },
        mimeType: { type: String },
        sizeBytes: { type: Number },
        uploadedAt: { type: Date },
    },
    { _id: false },
);

const applicationDetailsSchema = new mongoose.Schema(
    {
        applicationId: {
            type: mongoose.Schema.Types.ObjectId,
            unique: true,
            index: true,
        },
        paymentReference: { type: String, index: true },
        personal: {
            firstName: { type: String },
            lastName: { type: String },
            idNumberEncrypted: { type: String, select: false },
            idNumberLast4: { type: String },
            dateOfBirth: { type: Date },
            phoneNumber: { type: String },
            email: { type: String },
        },
        guardian: {
            firstName: { type: String },
            lastName: { type: String },
            relationship: { type: String },
            phoneNumber: { type: String },
            email: { type: String },
            residentialAddress: { type: String },
        },
        address: {
            streetAddress: { type: String },
            suburb: { type: String },
            town: { type: String },
            province: { type: String },
            postalCode: { type: String },
        },
        currentStatus: { type: String },
        school: {
            schoolName: { type: String },
            schoolLocation: { type: String },
            matricYear: { type: Number },
            highSchoolStatus: { type: String },
        },
        higherEducation: {
            institutionName: { type: String },
            institutionType: { type: String },
            qualificationName: { type: String },
            yearOfStudy: { type: String },
            studentNumber: { type: String },
        },
        courseChoices: { type: mongoose.Schema.Types.Mixed, default: [] },
        consent: {
            acceptedPopia: { type: Boolean },
            acceptedAt: { type: Date },
            guardianConsent: { type: Boolean },
        },
        documents: {
            type: [documentSchema],
            default: [],
        },
        submittedAt: { type: Date },
        lastSavedAt: { type: Date },
    },
    {
        timestamps: true,
        strict: false,
    },
);

export function getApplicationDetailsModel(connection) {
    if (!connection) {
        throw new Error("getApplicationDetailsModel requires a connection");
    }

    return (
        connection.models.ApplicationAssistanceDetails ||
        connection.model(
            "ApplicationAssistanceDetails",
            applicationDetailsSchema,
            "applicationDetails",
        )
    );
}
