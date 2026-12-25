import mongoose, { Schema } from "mongoose";
import { THEMES, TEXT_SPACINGS } from "../config/constants.js";

const userSettingsSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    fontSize: { type: Number, min: 12, max: 32, default: 16 },
    theme: { type: String, enum: THEMES, default: "light" },
    textSpacing: { type: String, enum: TEXT_SPACINGS, default: "normal" },
    reducedMotion: { type: Boolean, default: false },
    keyboardNavigation: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserSettings = mongoose.model("UserSettings", userSettingsSchema);
