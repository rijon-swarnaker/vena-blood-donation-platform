import dotenv from 'dotenv';
dotenv.config();
const env = {
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    FRONTEND_URL: process.env.FRONTEND_URL,
    // Base URL of the auth server (Next app) hosting /.well-known JWKS at /api/auth/jwks.
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_AI_MODEL: process.env.GEMINI_AI_MODEL,
};
export default env;
