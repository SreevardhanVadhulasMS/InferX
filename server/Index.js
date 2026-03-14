/*
  Loads environment variables from .env into process.env

  Why?
  So we can access:
  - MONGO_URI
  - JWT_SECRET
  - GOOGLE_CLIENT_ID
  - PORT
  without hardcoding them in the code.
*/
require("dotenv").config();

/*
  Import core libraries
*/
const express = require("express");     // Web framework for creating API server
const mongoose = require("mongoose");   // ODM → connects Node.js to MongoDB
const cors = require("cors");           // Allows frontend (different origin) to call this API

/*
  Import route module
  This file contains all /register /login /google logic
*/
const authRoutes = require("./routes/auth"); // path to auth router

/*
  Create Express application instance
  This app handles all incoming HTTP requests
*/
const app = express();

/* ───────── MIDDLEWARE ───────── */

/*
  Enable CORS

  Why?
  Your frontend runs on a different port (e.g., localhost:5173)
  Your backend runs on another port (e.g., localhost:5000)

  Browser blocks such requests by default for security.
  cors() allows them.
*/
app.use(cors());

/*
  Parse incoming JSON request body

  Without this:
  req.body would be undefined.

  Required for:
  axios.post("/login", { email, password })
*/
app.use(express.json());

/* ───────── ROUTES ───────── */

/*
  Mount auth routes under /api/auth

  This means:

  router.post("/login")   →  /api/auth/login
  router.post("/register")→  /api/auth/register
  router.get("/google")   →  /api/auth/google
*/
app.use("/api/auth", authRoutes);

/*
  Health check / test route

  Used to quickly verify:
  ✔ server is running
  ✔ deployment works
*/
app.get("/", (req, res) => {
  res.send("API is running...");
});

/* ───────── DB CONNECT ───────── */

/*
  Connect to MongoDB using connection string from .env

  This creates ONE global connection for the entire app.

  After this succeeds:
  Any model (User, etc.) can talk to MongoDB.
*/
mongoose.connect(process.env.MONGO_URI)

  // Runs if connection is successful
  .then(() => console.log("MongoDB connected"))

  // Runs if connection fails
  .catch(err => console.log(err));

/* ───────── SERVER ───────── */

/*
  Define port
  - Uses environment PORT in production
  - Falls back to 5000 locally
*/
const PORT = process.env.PORT || 5000;

/*
  Start the HTTP server

  Now the API is live and listening for requests.
*/
app.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);