import { Router } from "express";
import { createTrip } from "../controllers/tripController.js";

const router = Router();

router.post("/", createTrip);

export default router;
