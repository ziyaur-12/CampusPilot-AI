import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    role: {
      type: String,
      enum: ["student", "recruiter", "admin", "tpo"],
      default: "student",
    },

    college: { type: String, trim: true, maxlength: 160 },
    blocked: { type: Boolean, default: false },
    sessionVersion: { type: Number, default: 0 },
    companyVerified: { type: Boolean, default: false },
    isVerified: {
      type: Boolean,
      default: false,
    },

    savedJobs: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }], select: false },
    recruiter: {
      type: new mongoose.Schema({
        designation: String, phone: String, linkedin: String,
        company: String, industry: String, size: String, location: String,
        website: String, about: String, logo: String,
        roles: [String], workMode: String, hiringType: String, savedAt: Date,
      }, { _id: false }),
      select: false,
    },

    profile: {
      type: new mongoose.Schema({
        location: String, phone: String, goal: String, bio: String,
        linkedin: String, github: String, portfolio: String,
        technical: [String], soft: [String],
        education: [{ college: String, degree: String, year: String }],
        projects: [{ title: String, description: String, link: String }],
        experience: [{ company: String, role: String, duration: String, description: String }],
      }, { _id: false }),
      select: false,
    },
    profileUpdates: { type: [Date], select: false },
    avatar: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;