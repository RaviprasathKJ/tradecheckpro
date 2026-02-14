import express from "express";
import axios from "axios";
import { env } from "../env.js";

const router = express.Router();

const aiClient = axios.create({
  baseURL: env.AI_SERVICE_URL,
  timeout: 15000,
});

router.post("/ai/suggest", async (req, res, next) => {
  try {
    const response = await aiClient.post("/api/ai/suggest-strategy", req.body);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

router.post("/ai/interpret", async (req, res, next) => {
  try {
    const response = await aiClient.post("/api/ai/interpret", req.body);
    res.json(response.data);
  } catch (error) {
    next(error);
  }
});

export const aiRouter = router;
