
import express from "express";
import { ChatController } from "./chat.controller.js";

const router = express.Router();

router.post(
  "/general",
  ChatController.sendMessage
);

export const ChatRoutes = router;
