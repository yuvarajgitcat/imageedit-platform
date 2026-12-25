import mongoose, { Schema } from "mongoose";

const projectSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    imageFile: { type: String, required: true },
    imageMime: { type: String, required: true },
    imageSize: { type: Number, required: true },
    width: Number,
    height: Number,
    editState: { type: Schema.Types.Mixed, default: {} },
    historySeq: { type: Number, default: 0 }, // atomic counter for edit steps
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, updatedAt: -1 });

export const Project = mongoose.model("Project", projectSchema);
