import mongoose from "mongoose";

const ResumeSchema = new mongoose.Schema(
  {
    // optional: legacy resumes saved before login have no owner
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    title: { type: String, default: "Untitled resume" },
    template: { type: String, default: "modern" },
    sections: [{ _id: false, id: String, label: String, enabled: Boolean }],

    name: String,
    contact: {
      email: String,
      phone: String,
      location: String,
      linkedin: String,
    },
    summary: String,

    skills: [String],

    experience: [
      {
        title: String,
        company: String,
        startDate: String,
        endDate: String,
        bullets: [String],
      },
    ],

    education: [
      {
        degree: String,
        school: String,
      },
    ],
  },
  { timestamps: true }
);

ResumeSchema.index({ owner: 1, updatedAt: -1 });

export default mongoose.model("Resume", ResumeSchema);
