import mongoose, { Schema } from "mongoose";

// key examples: "tool:blur", "images_processed"
const usageStatSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
});

export const UsageStat = mongoose.model("UsageStat", usageStatSchema);
