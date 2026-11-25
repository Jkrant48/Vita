import { Router } from "express";
import express from "express";
import {
  createDestination,
  deleteDestination,
  listAdminDestinations,
  uploadDestinationImage,
} from "../controllers/destinationController.js";
import { listTrips } from "../controllers/tripController.js";
import {
  createPackage,
  deletePackage,
  listAdminPackages,
} from "../controllers/packageController.js";
import {
  authenticateAdmin,
  clearAdminSession,
  createAdminSession,
  isAdminAuthenticated,
} from "../middleware/adminAuth.js";

const router = Router();

router.post("/login", createAdminSession);
router.get("/session", (request, response) => {
  response.json({ authenticated: isAdminAuthenticated(request) });
});
router.post("/logout", clearAdminSession);
router.get("/destinations", authenticateAdmin, listAdminDestinations);
router.post(
  "/destinations/image",
  authenticateAdmin,
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  uploadDestinationImage,
);
router.post("/destinations", authenticateAdmin, createDestination);
router.delete("/destinations/:id", authenticateAdmin, deleteDestination);
router.post("/packages", authenticateAdmin, createPackage);
router.get("/packages", authenticateAdmin, listAdminPackages);
router.delete("/packages/:id", authenticateAdmin, deletePackage);
router.get("/travel-requests", authenticateAdmin, listTrips);

export default router;
