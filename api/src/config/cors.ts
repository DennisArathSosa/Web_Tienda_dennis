
import type { CorsOptions } from 'cors';
import { env } from "./index.js";

const allowedOrigins = new Set(
    env.CORS_ORIGIN
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
);

export const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
            callback(null, true);
            return;
        }

        callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },

    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
    ],

    exposedHeaders: [
        "X-Request-ID",
        "RateLimit",
        "RateLimit-Policy",
        "Retry-After",
    ],

    credentials: false,

    optionsSuccessStatus: 204,
};
