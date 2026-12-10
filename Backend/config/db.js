const mongoose = require("mongoose");

// Reuse one connection across requests (important on Vercel, where the
// function instance is kept warm between invocations).
let connectionPromise = null;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) return mongoose.connection;

    if (!process.env.MONGODB_URI) {
        console.error("MONGODB_URI is missing from environment variables");
        return null;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose
            .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
            .then((conn) => {
                console.log("MongoDB Connected Successfully");
                return conn;
            })
            .catch((err) => {
                console.error("Error connecting to MongoDB:", err.message);
                connectionPromise = null; // allow a retry on the next request
                // Locally, stop the server so the problem is obvious.
                // On Vercel, keep running so the API can return a proper error.
                if (!process.env.VERCEL) process.exit(1);
                return null;
            });
    }

    return connectionPromise;
};

module.exports = connectDB;
