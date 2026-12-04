import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer } from 'better-auth/plugins';
import { expo } from '@better-auth/expo';
import bcrypt from 'bcryptjs';
import {
  getDb,
} from '@manhaj/db';
import { betterAuthUser, betterAuthAccount, betterAuthSession, betterAuthVerification } from '@manhaj/db/schema';

const baseURL = process.env.BETTER_AUTH_URL || 'https://manhaj-api-five.vercel.app';
const webURL = process.env.MANHAJ_WEB_ORIGIN ? new URL(process.env.MANHAJ_WEB_ORIGIN) : undefined;
if (webURL && (!['http:', 'https:'].includes(webURL.protocol) || webURL.hostname.includes('*') ||
    webURL.username || webURL.password || webURL.pathname !== '/' || webURL.search || webURL.hash)) {
  throw new Error('MANHAJ_WEB_ORIGIN must be one exact HTTP or HTTPS origin.');
}

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET || 'manhaj-better-auth-secret-key-12345',
  database: drizzleAdapter(getDb(), {
    provider: 'pg',
    schema: {
      user: betterAuthUser,
      session: betterAuthSession,
      account: betterAuthAccount,
      verification: betterAuthVerification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    password: {
      hash: async (password: string) => {
        return await bcrypt.hash(password, 10);
      },
      verify: async ({ password, hash }: { password: string; hash: string }) => {
        return await bcrypt.compare(password, hash);
      },
    },
  },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'student',
        input: true,
      },
      termId: {
        type: 'string',
        required: false,
      },
    },
  },
  plugins: [
    bearer(),
    expo(),
  ],
  trustedOrigins: [
    ...(webURL ? [webURL.origin] : []),
    'http://localhost:5173',
    'https://manhaj-api-five.vercel.app',
    'https://manhaj-dashboard.vercel.app',
    'https://manhaj-api-five.vercel.app',
    'http://127.0.0.1:5173',
    ...(process.env.DASHBOARD_URL ? [process.env.DASHBOARD_URL] : []),
    'exp://',
    'exp://**',
    'exp://*/**',
    'exp://192.168.*.*:*/**',
    'exp+*://**',
    'exp+*://*/**',
    'exp+manhaj://',
    'exp+manhaj://**',
    'exp+manhaj://*/**',
    'exp+manhaj://expo-development-client',
    'exp+manhaj://expo-development-client/**',
    'manhaj://',
    'manhaj://**',
    'manhaj://*/**',
    'http://192.168.*:*',
    'http://192.168.*.*:*',
    'http://192.168.*:*/**',
    'http://192.168.*.*:*/**',
    'com.manhaj.student:///(tabs)'
  ],
});



