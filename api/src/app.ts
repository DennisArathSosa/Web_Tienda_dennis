
import express from "express";
import helmet from "helmet";
import cors from "cors";

// import authRoutes from "./routes/authRoutes.js";
// import userRoutes from "./routes/userRoutes.js";

import cartRoutes from "./routes/cartRoutes.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFoundhandler.js";
import { corsOptions } from "./config/cors.js";
import { apiRateLimiter } from "./middlewares/rateLimiter.js";
import { env } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";


const app = express();

app.set(
  "trust proxy",
  env.TRUST_PROXY ? "loopback" : false
);

app.use(helmet());
app.use(cors(corsOptions));
app.use(requestLogger);
app.use(apiRateLimiter);

app.use(
  express.json({
    limit: "1mb",
  })
);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "webstore-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/debug/ip", (req, res) => {
  res.status(200).json({
    ip: req.ip,
    ips: req.ips,
    trustProxy: req.app.get("trust proxy"),
    forwardedFor: req.headers["x-forwarded-for"] ?? null,
  });
});

// Rutas de la API
// app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
