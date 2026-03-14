const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:     { type: String, default: null },       // null for Google users
    googleId:     { type: String, default: null },       // null for local users
    authProvider: { type: String, enum: ["local", "google"], default: "local" },
    avatar:       { type: String, default: null },       // Google profile photo URL
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);