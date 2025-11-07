import jwt, { decode } from "jsonwebtoken";
import User from "../models/User.js";

// authorization: xác minh user là ai ?
export const protectedRoute = async (req, res, next) => {
    try {
        // Lấy accesstoken từ header Authorization
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: "No access token provided." });
        }

        // Xác minh token hợp lệ không ?
        jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, async(err, decodedUser) => {
            if (err) {
                return res.status(403).json({ message: "Invalid access token." });
            }

            // Lấy user từ token
            const user = await User.findById(decodedUser.userId).select("-hashedPassword");
            if (!user) {
                return res.status(404).json({ message: "User not found." });
            }

            // Gắn user vào req.user để các controller sau có thể dùng
            req.user = user;
            next();
        });

        
    } catch (error) {
        console.error("Error in auth middleware:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
}