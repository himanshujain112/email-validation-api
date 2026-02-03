import { Router } from "express";
import { singleValidateController } from "../controllers/single.controller";
import { bulkValidateController } from "../controllers/bulk.controller";
import { bulkEmailLimiter, singleEmailLimiter } from "../infra/rateLimiter";
const router = Router();

// Single email
router.get("/validate", singleEmailLimiter, singleValidateController);

// Bulk
router.post("/bulk", bulkEmailLimiter, bulkValidateController);

export default router;
