import mongoose, { Schema } from "mongoose";

const feedbackSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

feedbackSchema.index({ createdAt: -1 });

export const Feedback = mongoose.model("Feedback", feedbackSchema);
