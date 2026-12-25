import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { CONSENT_VERSION } from "../config/constants.js";

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user", index: true },
    refreshTokenHash: { type: String, select: false },
    consent: {
      accepted: { type: Boolean, default: false },
      acceptedAt: Date,
      version: String,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.isPasswordCorrect = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.statics.consentFor = () => ({
  accepted: true,
  acceptedAt: new Date(),
  version: CONSENT_VERSION,
});

export const User = mongoose.model("User", userSchema);
