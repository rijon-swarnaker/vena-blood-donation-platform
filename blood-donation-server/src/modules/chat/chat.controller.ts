
import { Request, Response, NextFunction } from "express";
import { ChatService } from "./chat.service.js";

const sendMessage = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { message } = req.body;

    // Validate message
    if (!message || typeof message !== "string") {
      res.status(400).json({
        success: false,
        message: "Message is required.",
      });
      return;
    }

    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      res.status(400).json({
        success: false,
        message: "Message cannot be empty.",
      });
      return;
    }

    if (trimmedMessage.length > 1000) {
      res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
      return;
    }

    const reply = await ChatService.getChatReply(trimmedMessage);

    res.status(200).json({
      success: true,
      message: "AI response generated successfully.",

      data: {
        message: reply,
      },
    });

  } catch (error) {
    console.error("Gemini Chatbot Error:", error);

    next(error);
  }
};

export const ChatController = {
  sendMessage,
};
