import mongoose, { Schema } from "mongoose";

const presetSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    values: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

presetSchema.index({ owner: 1, name: 1 }, { unique: true });

export const Preset = mongoose.model("Preset", presetSchema);
