import express, { Application, Request, Response } from "express";
import cors from "cors";
import router from "./routes/index.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import { FundController } from "./modules/fund/fund.controller.js";


const app: Application = express();
app.use(cors());

app.post(
  "/api/v1/funds/webhook",
  express.raw({ type: "application/json" }),
  (req, res, next) => {
    console.log("Stripe webhook received!");
    next();
  },
  FundController.handleStripeWebhook
);


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Express TypeScript API is running",
  });
});

app.use(globalErrorHandler);

export default app;
