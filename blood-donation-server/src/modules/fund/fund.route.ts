import express, { Request } from "express";
import { FundController } from "./fund.controller.js";
const router = express.Router();

router.get('/', FundController.getAllFunds);

 export const FundsRoutes =  router