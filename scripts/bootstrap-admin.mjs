import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const mongoUri = process.env.MONGODB_URI;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.ADMIN_NAME?.trim() || "AI Studio Admin";
const password = process.env.ADMIN_PASSWORD;

if (!mongoUri || !email) {
  console.error("Set MONGODB_URI and ADMIN_EMAIL in .env.local before bootstrapping the first administrator.");
  process.exit(1);
}
if (password && Buffer.byteLength(password, "utf8") > 72) {
  console.error("ADMIN_PASSWORD must be no more than 72 UTF-8 bytes.");
  process.exit(1);
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });
const User = mongoose.models.User ?? mongoose.model("User", userSchema);

try {
  await mongoose.connect(mongoUri);
  if (await User.exists({ role: "admin" })) {
    throw new Error("An administrator already exists. Bootstrap is only for the first admin; use the admin panel to manage users.");
  }

  const existingUser = await User.findOne({ email }).exec();
  if (existingUser) {
    existingUser.role = "admin";
    existingUser.isActive = true;
    await existingUser.save();
    console.log(`Promoted the existing account ${email} to administrator. Its password was not changed.`);
  } else {
    if (!password || password.length < 12) {
      throw new Error("For a new admin account, set ADMIN_PASSWORD to a unique password with at least 12 characters.");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({ name, email, passwordHash, role: "admin", isActive: true });
    console.log(`Created the first administrator account: ${email}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to bootstrap administrator.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
