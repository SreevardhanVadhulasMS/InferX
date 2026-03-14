/*
  EXPRESS → used to create route handlers
*/
const express  = require("express");

/*
  BCRYPT → hashes passwords & compares hashed passwords securely
*/
const bcrypt   = require("bcryptjs");

/*
  JWT → creates & verifies authentication tokens
  Used for stateless login sessions
*/
const jwt      = require("jsonwebtoken");

/*
  AXIOS → used here for server-to-server HTTP calls
  (Google OAuth token exchange + profile fetch)
*/
const axios    = require("axios");

/*
  USER MODEL → interface to MongoDB "users" collection
*/
const User     = require("../models/User");

/*
  Router = mini Express app
  All routes here will be mounted under /api/auth
*/
const router = express.Router();

/* ─────────────────────────────────────────
   HELPERS
───────────────────────────────────────── */

/*
  SIGN TOKEN
  Creates a JWT for the authenticated user.

  Payload → data stored INSIDE token
  Secret  → used to sign token (from .env)
  Expiry  → token validity duration

  This token will be stored on the frontend and sent in future requests.
*/
function signToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

/*
  SAFE USER
  Removes sensitive fields before sending user to frontend.

  NEVER send:
  ❌ password
  ❌ internal fields

  Only send what UI needs.
*/
function safeUser(user) {
  return {
    id:           user._id,
    name:         user.name,
    email:        user.email,
    avatar:       user.avatar,
    authProvider: user.authProvider,
  };
}

/* ─────────────────────────────────────────
   LOCAL — REGISTER
   POST /api/auth/register
───────────────────────────────────────── */

router.post("/register", async (req, res) => {
  try {

    /*
      1️⃣ GET DATA FROM FRONTEND (axios request body)
    */
    const { name, email, password } = req.body;

    /*
      2️⃣ VALIDATION
    */
    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required." });

    if (password.length < 8)
      return res.status(400).json({ message: "Password must be at least 8 characters." });

    /*
      3️⃣ CHECK IF USER ALREADY EXISTS IN MONGODB
      DB OPERATION → READ
    */
    const exists = await User.findOne({ email });

    if (exists)
      return res.status(409).json({ message: "An account with this email already exists." });

    /*
      4️⃣ HASH PASSWORD (SECURITY)
      We NEVER store plain password in DB
    */
    const hashed = await bcrypt.hash(password, 12);

    /*
      5️⃣ CREATE USER IN MONGODB
      DB OPERATION → WRITE
    */
    const user = await User.create({
      name,
      email,
      password:     hashed,
      authProvider: "local",
    });

    /*
      6️⃣ CREATE AUTH TOKEN
    */
    const token = signToken(user);

    /*
      7️⃣ SEND RESPONSE TO FRONTEND
      Frontend will store token in localStorage
    */
    res.status(201).json({ token, user: safeUser(user) });

  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

/* ─────────────────────────────────────────
   LOCAL — LOGIN
   POST /api/auth/login
───────────────────────────────────────── */

router.post("/login", async (req, res) => {
  try {

    /*
      1️⃣ GET DATA FROM FRONTEND
    */
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });

    /*
      2️⃣ FIND USER IN DB
    */
    const user = await User.findOne({ email });

    if (!user)
      return res.status(401).json({ message: "Invalid email or password." });

    /*
      3️⃣ PREVENT LOGIN IF ACCOUNT IS GOOGLE-ONLY
    */
    if (user.authProvider === "google")
      return res.status(400).json({ message: "This account uses Google sign-in. Please continue with Google." });

    /*
      4️⃣ COMPARE PASSWORD WITH HASHED PASSWORD
    */
    const match = await bcrypt.compare(password, user.password);

    if (!match)
      return res.status(401).json({ message: "Invalid email or password." });

    /*
      5️⃣ CREATE TOKEN → USER IS AUTHENTICATED
    */
    const token = signToken(user);

    /*
      6️⃣ SEND TOKEN + USER DATA TO FRONTEND
    */
    res.json({ token, user: safeUser(user) });

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

/* ─────────────────────────────────────────
   GOOGLE — STEP 1
   REDIRECT USER TO GOOGLE LOGIN PAGE
───────────────────────────────────────── */

router.get("/google", (req, res) => {

  /*
    Build Google OAuth URL with required parameters
  */
  const params = new URLSearchParams({
    client_id:     process.env.GOOGLE_CLIENT_ID,
    redirect_uri:  process.env.GOOGLE_CALLBACK_URL,
    response_type: "code",
    scope:         "openid email profile",
    access_type:   "offline",
    prompt:        "select_account",
  });

  /*
    Redirect browser → Google login page
    React app is temporarily unloaded here
  */
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

/* ─────────────────────────────────────────
   GOOGLE — STEP 2
   CALLBACK FROM GOOGLE
───────────────────────────────────────── */

router.get("/google/callback", async (req, res) => {

  /*
    Google sends an authorization code here
  */
  const { code } = req.query;

  if (!code) {
    return res.redirect(`${process.env.CLIENT_URL}/login?error=google_cancelled`);
  }

  try {

    /*
      1️⃣ EXCHANGE CODE → ACCESS TOKEN
      SERVER → GOOGLE API
    */
    const tokenRes = await axios.post(
      "https://oauth2.googleapis.com/token",
      new URLSearchParams({
        code,
        client_id:     process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri:  process.env.GOOGLE_CALLBACK_URL,
        grant_type:    "authorization_code",
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const { access_token } = tokenRes.data;

    /*
      2️⃣ FETCH GOOGLE USER PROFILE
    */
    const profileRes = await axios.get(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      { headers: { Authorization: `Bearer ${access_token}` } }
    );

    const { id: googleId, email, name, picture } = profileRes.data;

    /*
      3️⃣ FIND OR CREATE USER IN MONGODB
    */
    let user = await User.findOne({ email });

    if (user) {

      /*
        LINK GOOGLE ACCOUNT TO EXISTING LOCAL USER
      */
      if (!user.googleId) {
        user.googleId     = googleId;
        user.authProvider = "google";
        user.avatar       = picture;
        await user.save();
      }

    } else {

      /*
        CREATE NEW GOOGLE USER
      */
      user = await User.create({
        name,
        email,
        googleId,
        authProvider: "google",
        avatar: picture,
      });
    }

    /*
      4️⃣ CREATE APP TOKEN (NOT GOOGLE TOKEN)
    */
    const token = signToken(user);

    /*
      5️⃣ REDIRECT BACK TO FRONTEND
      Frontend will extract token and store it.
    */
    const userEncoded = encodeURIComponent(JSON.stringify(safeUser(user)));

    res.redirect(
      `${process.env.CLIENT_URL}/auth/success?token=${token}&user=${userEncoded}`
    );

  } catch (err) {
    console.error("Google OAuth error:", err.response?.data || err.message);
    res.redirect(`${process.env.CLIENT_URL}/login?error=google_failed`);
  }
});

/* ─────────────────────────────────────────
   VERIFY TOKEN — CHECK IF USER IS LOGGED IN
   GET /api/auth/me
───────────────────────────────────────── */

router.get("/me", async (req, res) => {
  try {

    /*
      1️⃣ READ TOKEN FROM REQUEST HEADER
      Authorization: Bearer <token>
    */
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer "))
      return res.status(401).json({ message: "No token provided." });

    const token = header.split(" ")[1];

    /*
      2️⃣ VERIFY TOKEN
      If invalid / expired → error
    */
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    /*
      3️⃣ GET USER FROM DB USING ID STORED IN TOKEN
    */
    const user = await User.findById(decoded.id).select("-password");

    if (!user)
      return res.status(404).json({ message: "User not found." });

    /*
      4️⃣ SEND USER DATA → FRONTEND CONFIRMS SESSION
    */
    res.json({ user: safeUser(user) });

  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
  }
});

/*
  Export router so server.js can mount it at /api/auth
*/
module.exports = router;