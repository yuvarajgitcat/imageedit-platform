import mongoose, { Schema } from "mongoose";
import { TOOLS } from "../config/constants.js";

const editHistorySchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    seq: { type: Number, required: true },
    tool: { type: String, enum: TOOLS, required: true },
    params: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Two requests can never create the same step number for one project.
editHistorySchema.index({ project: 1, seq: 1 }, { unique: true });
editHistorySchema.index({ owner: 1 });

export const EditHistory = mongoose.model("EditHistory", editHistorySchema);
