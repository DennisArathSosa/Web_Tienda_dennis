import { randomUUID } from "node:crypto";
import pinoHttpImport from "pino-http";

import { logger } from "../lib/logger.js";

const pinoHttp = pinoHttpImport.default ?? pinoHttpImport;

export const requestLogger = pinoHttp({
  logger,

  genReqId: (_req, res) => {
    const requestId = randomUUID();
    res.setHeader("X-Request-ID", requestId);
    return requestId;
  },

  customProps: (req) => ({
    requestId: req.id,
  }),

  serializers: {
    req(req) {
      return {
        method: req.method,
        url: req.url,
      };
    },

    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
});