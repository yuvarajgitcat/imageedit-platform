// Creates (or fixes) the admin account from ADMIN_* values in .env
// Run:  npm run seed:admin
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../db/connect.js";
import { User } from "../models/user.model.js";
import { isEmail, isUsername, isStrongPassword } from "../utils/validators.js";

const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
const username = (process.env.ADMIN_USERNAME || "").toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD || "";

if (!isEmail(email) || !isUsername(username) || !isStrongPassword(password)) {
  console.error("Check ADMIN_EMAIL, ADMIN_USERNAME and ADMIN_PASSWORD in .env (password: 8+ chars, letter + number).");
  process.exit(1);
}
if (env.isProd && password === "ChangeMe123") {
  console.error("Change the default ADMIN_PASSWORD before running in production.");
  process.exit(1);
}

await connectDB();
let admin = await User.findOne({ $or: [{ email }, { username }] }).select("+password");
if (admin) {
  admin.role = "admin";
  admin.password = password; // hashed again by the model
  await admin.save();
  console.log(`Existing account "${admin.username}" is now admin.`);
} else {
  await User.create({
    fullName: "Administrator", username, email, password, role: "admin",
    consent: User.consentFor(),
  });
  console.log(`Admin "${username}" created.`);
}
await disconnectDB();
