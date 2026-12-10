const mongoose = require("mongoose");

// Reuse one connection across requests (important on Vercel, where the
// function instance is kept warm between invocations).
let connectionPromise = null;
let lastError = "";

// Turn a raw MongoDB error into a short, safe hint (never includes the URI).
const explain = (err) => {
    const msg = String(err?.message || err || "");
    if (/bad auth|authentication failed/i.test(msg)) {
        return "MongoDB rejected the username/password in MONGODB_URI. Check the database user's password (special characters like @ must be URL-encoded).";
    }
    if (/whitelist|IP.*not allowed|Could not connect to any servers|ServerSelection|timed out|ETIMEDOUT|ECONNREFUSED|ECONNRESET/i.test(msg)) {
        return "Could not reach MongoDB Atlas. In Atlas → Network Access, allow 0.0.0.0/0 so Vercel's servers can connect.";
    }
    if (/ENOTFOUND|querySrv|EREFUSED/i.test(msg)) {
        return "The MongoDB host in MONGODB_URI could not be found. Check the cluster address.";
    }
    if (/Invalid scheme|Invalid connection string|URI/i.test(msg)) {
        return "MONGODB_URI is not a valid MongoDB connection string.";
    }
    return "Could not connect to MongoDB.";
};

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) return mongoose.connection;

    if (!process.env.MONGODB_URI) {
        lastError = "MONGODB_URI is not set. Add it in your hosting provider's environment variables (e.g. Vercel → Settings → Environment Variables) and redeploy.";
        console.error(lastError);
        return null;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose
            .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
            .then((conn) => {
                lastError = "";
                console.log("MongoDB Connected Successfully");
                return conn;
            })
            .catch((err) => {
                lastError = explain(err);
                console.error("Error connecting to MongoDB:", err.message);
                connectionPromise = null; // allow a retry on the next request
                // Locally, stop the server so the problem is obvious.
                // On Vercel, keep running so the API can return a helpful error.
                if (!process.env.VERCEL) process.exit(1);
                return null;
            });
    }

    return connectionPromise;
};

const getDbError = () => lastError;

module.exports = connectDB;
module.exports.getDbError = getDbError;
