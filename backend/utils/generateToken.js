import jwt from "jsonwebtoken";

const generateToken = (userId, version = 0) => {
  return jwt.sign(
    { id: userId, version },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
};

export default generateToken;