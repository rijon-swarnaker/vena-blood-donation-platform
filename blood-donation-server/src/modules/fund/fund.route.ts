import express, { Request } from "express";
import { FundController } from "./fund.controller.js";
const router = express.Router();

router.get('/', FundController.getAllFunds);
router.get('/contributions', FundController.getFundContributions);

 export const FundsRoutes =  router