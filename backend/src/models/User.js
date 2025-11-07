import mongoose from "mongoose";

const userScheme = new mongoose.Schema({
     username: {
        type: String,
        required: true,
        unique: true,
        trim: true, // tu xoa khoa trang thua khi luu
        lowercase: true,    // chuyen sang toan bo ky tu thuong khi luu
    },
    hashedPassword: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        unique: true,
        require: true,
        lowercase: true,
        trim: true,
    },
    displayName: {
        type: String,
        required: true,
        trim: true,
    },
    avatarUrl: {
        type: String,     // Link CND de hien thi
    },
    avatarId: {
        type: String,     // Cloudinary public_id de xoa hinh
    },
    bio: {
        type: String,
        maxLength: 500,
    },
    phone: {
        type: String,
        sparse: true,   // cho phep so dien thoai trung lap voi nhung gia tri null
    }
}, (
    { timestamps: true }    // giup tao createdAt va updatedAt
));

const User = mongoose.model("User", userScheme);
export default User;