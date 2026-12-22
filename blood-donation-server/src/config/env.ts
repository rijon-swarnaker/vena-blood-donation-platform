import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  FRONTEND_URL: string;
}
const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV:process.env.NODE_ENV as string,
  DATABASE_URL: process.env.DATABASE_URL as string,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY as string,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET as string,
  FRONTEND_URL: process.env.FRONTEND_URL as string,
    
};
export default env;