import bcrypt from "bcrypt";
import User from "../models/User.js";
import Session from "../models/Session.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const ACCESS_TOKEN_TTL = "30m";
const REFRESH_TOKEN_TTL = 14 * 24 * 60 * 60 * 1000; // 14 days in milliseconds

export const signUp = async (req, res) => {
    try {
        const { username, password, email, firstName, lastName } = req.body;

        if (!username || !password || !email || !firstName || !lastName) {
            return res.status(400).json({
                message: "Không thể thiếu username, password, email, firstName, và lastName",
            });
        }

        // kiem tra username ton tai chua
        const existingUser = await User.findOne({ username });

        if (existingUser) {
            return res.status(409).json({ message: "Username already taken." });
        }

        // ma hoa password
        const hashedPassword = await bcrypt.hash(password, 10); // salt = 10 hash password 2^10 lan = 200milli giay

        // tao user moi trong db
        await User.create({
            username,
            hashedPassword,
            email,
            displayName: `${firstName} ${lastName}`,
        });

        // return
        return res.sendStatus(204);
    } catch (error) {
        console.error("Error during sign up:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
};

export const signIn = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: "Thieu username hoac password" });
        }

        // lay hash password tu db so voi password input
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: "Sai username hoac password" });
        }

        // kiem tra password
        const passwordMatch = await bcrypt.compare(password, user.hashedPassword);
        if (!passwordMatch) {
            return res.status(401).json({ message: "Sai username hoac password" });
        }

        // nếu khớp, tạo accessToken với JWT
        const accessToken = jwt.sign({ userId: user._id }, process.env.ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_TOKEN_TTL,
        });

        // Tạo refreshToken
        const refreshToken = crypto.randomBytes(64).toString("hex");

        // Tạo session mới để lưu refreshToken
        await Session.create({
            userId: user._id,
            refreshToken,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL),
        });

        // return refresh token trong cookie
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true, // cookies khong the truy cap bang JS
            secure: true, // chi gui cookies tren ket noi HTTPS
            sameSite: "none", // backend va frontend deploy rieng
            maxAge: REFRESH_TOKEN_TTL,
        });

        // trả access token trong res
        return res.status(200).json({ message: `User ${user.displayName} signed in successfully`, accessToken });
    } catch (error) {
        console.error("Error during sign in:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
};

export const signOut = async (req, res) => {
    try {
        // Lấy refresh token từ cookie
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            return res.status(400).json({ message: "Refresh token not provided." });
        }
        // Xóa refreshToken trong Sesssion
        await Session.findOneAndDelete({ refreshToken: refreshToken });

        // Xóa cookie
        res.clearCookie("refreshToken");

        return res.sendStatus(204);
    } catch (error) {
        console.error("Error during sign out:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
};

export const refreshToken = async (req, res) => {
    try {
        // Lấy refresh token từ cookie
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            return res.status(400).json({ message: "Refresh token not provided." });
        }

        // So sánh refresh token với db
        const session = await Session.findOne({ refreshToken: refreshToken });
        if (!session) {
            return res.status(401).json({ message: "Invalid refresh token." });
        }

        // check hết hạn chưa
        if (session.expiresAt < new Date()) {
            // xoa session
            await Session.findOneAndDelete({ refreshToken: refreshToken });
            return res.status(403).json({ message: "Refresh token has expired." });
        }
        // trả access token mới
        const accessToken = jwt.sign({ userId: session.userId }, process.env.ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_TOKEN_TTL,
        });
        // return
        return res.status(200).json({ accessToken });
    } catch (error) {
        console.error("Error during token refresh:", error);
        return res.status(500).json({ message: "Internal server error." });
    }
};
