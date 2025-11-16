const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

const provider = require("../controllers/providerController");

// Search patient
router.get("/search", auth, provider.searchPatients);

// My patients
router.get("/my-patients", auth, provider.getMyPatients);

// Upload document for patient
router.post("/:patientId/upload", auth, upload.single("file"), provider.uploadDocument);

// Access requests
router.get("/access-requests", auth, provider.getAccessRequests);
router.post("/access-requests/:id/approve", auth, provider.approveRequest);
router.post("/access-requests/:id/reject", auth, provider.rejectRequest);
router.post("/request-access/:patientId", auth, provider.requestAccess);

// Dashboard metrics
router.get("/metrics", auth, provider.getMetrics);

module.exports = router;
