import { Router } from "express";

import {
  getCart,
  addToCart,
  removeFromCart,
} from "../controllers/cartController.js";

import { authenticate } from "../middlewares/authenticate.js";

const router = Router();

router.use(authenticate);

router.get("/", getCart);
router.post("/", addToCart);
router.delete("/:id", removeFromCart);

export default router;