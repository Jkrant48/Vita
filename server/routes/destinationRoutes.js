import { Router } from "express";
import { listDestinations } from "../controllers/destinationController.js";

const router = Router();

router.get("/", listDestinations);

export default router;
