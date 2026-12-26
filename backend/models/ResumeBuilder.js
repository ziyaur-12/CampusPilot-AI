import mongoose from "mongoose";

const resumeBuilderSchema = new mongoose.Schema(
  {
    label: { type: String, default: "My resume" },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    personal: {
      fullName: String,
      email: String,
      phone: String,
      location: String,
      linkedin: String,
      github: String,
      portfolio: String,
    },

    summary: {
      type: String,
      default: "",
    },

    education: [
      {
        college: String,
        degree: String,
        branch: String,
        startYear: String,
        endYear: String,
        cgpa: String,
      },
    ],

    experience: [
      {
        company: String,
        role: String,
        duration: String,
        description: String,
      },
    ],

    projects: [
      {
        title: String,
        techStack: String,
        description: String,
        github: String,
      },
    ],

    skills: [
      {
        type: String,
      },
    ],

    certifications: [
      {
        title: String,
        issuer: String,
        year: String,
      },
    ],

    achievements: [{ description: String }],

    template: {
      type: String,
      default: "modern",
    },
  },
  {
    timestamps: true,
  }
);

resumeBuilderSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model(
  "ResumeBuilder",
  resumeBuilderSchema
);