import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

// ==============================
// Register User
// ==============================

export const register = async (req, res) => {
  try {
    const { fullName, email, password, role = "student" } = req.body ?? {};
    const college = role === "tpo" && typeof req.body.college === "string" ? req.body.college.trim() : undefined;
    if (role === "tpo" && (!college || college.length > 160)) return res.status(400).json({ message: "Enter your college name." });
    if (!["student", "recruiter", "tpo"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid account type" });
    }

    // Validation
    if (typeof fullName !== "string" || !fullName.trim() ||
        typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim()) ||
        typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({
        success: false,
        message: "Enter a name, valid email and password (minimum 8 characters, maximum 72 bytes)",
      });
    }

    // Check existing user
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      fullName,
      email,
      password: hashedPassword,
      college,
      role,
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }

    if (user.blocked) return res.status(403).json({ message: "Account blocked. Contact support." });
    const token = generateToken(user._id, user.sessionVersion);

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: "Login Successful",
      user: {
        avatar: user.avatar,
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {

    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });

  }
};
export const logout = (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: "Logged Out Successfully",
  });
};

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};