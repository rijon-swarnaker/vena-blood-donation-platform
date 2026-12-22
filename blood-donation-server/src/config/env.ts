import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  FRONTEND_URL: string;
  BETTER_AUTH_URL: string;
  GEMINI_API_KEY?: string;
  GEMINI_AI_MODEL?: string;


}
const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV:process.env.NODE_ENV as string,
  DATABASE_URL: process.env.DATABASE_URL as string,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY as string,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET as string,
  FRONTEND_URL: process.env.FRONTEND_URL as string,
  // Base URL of the auth server (Next app) hosting /.well-known JWKS at /api/auth/jwks.
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_AI_MODEL: process.env.GEMINI_AI_MODEL,
    
};
export default env;