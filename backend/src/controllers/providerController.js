const Patient = require("../models/Patient");
const Document = require("../models/Document");
const AccessRequest = require("../models/AccessRequest");
const { logAudit } = require("../services/auditService");

// --------------------------------
// SEARCH PATIENT
// --------------------------------
exports.searchPatients = async (req, res) => {
  try {
    const q = req.query.query || "";
    const results = await Patient.find({ name: new RegExp(q, "i") }).limit(20);
    res.json({ success: true, results });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// MY PATIENTS
// --------------------------------
exports.getMyPatients = async (req, res) => {
  try {
    const providerId = req.user.id;
    const patients = await Patient.find({ assignedProviders: providerId });
    res.json({ success: true, patients });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// UPLOAD A DOCUMENT
// --------------------------------
exports.uploadDocument = async (req, res) => {
  try {
    const { patientId } = req.params;
    const providerId = req.user.id;
    const file = req.file;

    const doc = await Document.create({
      patient: patientId,
      uploadedBy: providerId,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      url: file.path
    });

    await logAudit(providerId, "upload_document", { patientId });

    res.json({ success: true, document: doc });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// ACCESS REQUESTS LIST
// --------------------------------
exports.getAccessRequests = async (req, res) => {
  try {
    const providerId = req.user.id;
    const requests = await AccessRequest.find({ requester: providerId })
      .populate("patient requester");
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// APPROVE REQUEST
// --------------------------------
exports.approveRequest = async (req, res) => {
  try {
    const reqId = req.params.id;

    const requestObj = await AccessRequest.findById(reqId);
    requestObj.status = "approved";
    await requestObj.save();

    await Patient.findByIdAndUpdate(requestObj.patient, {
      $addToSet: { assignedProviders: requestObj.requester }
    });

    await logAudit(req.user.id, "approved_access", { requestId: reqId });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// REJECT REQUEST
// --------------------------------
exports.rejectRequest = async (req, res) => {
  try {
    const reqId = req.params.id;

    const requestObj = await AccessRequest.findById(reqId);
    requestObj.status = "rejected";
    await requestObj.save();

    await logAudit(req.user.id, "rejected_access", { requestId: reqId });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// --------------------------------
// METRICS
// --------------------------------
exports.getMetrics = async (req, res) => {
  try {
    const providerId = req.user.id;

    const totalPatients = await Patient.countDocuments({ assignedProviders: providerId });
    const pendingAccess = await AccessRequest.countDocuments({ status: "pending" });
    const recentUploads = await Document.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7*24*60*60*1000) }
    });

    res.json({
      success: true,
      metrics: { totalPatients, pendingAccess, recentUploads }
    });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

exports.requestAccess = async (req, res) => {
  try {
    const providerId = req.user.id;
    const patientId = req.params.patientId;

    // Check if already requested
    const existing = await AccessRequest.findOne({
      patient: patientId,
      requester: providerId,
      status: "pending"
    });

    if (existing) {
      return res.json({ success: false, message: "Request already pending" });
    }

    const newReq = await AccessRequest.create({
      patient: patientId,
      requester: providerId,
      status: "pending"
    });

    // Optional audit log
    await logAudit(providerId, "requested_access", { patientId });

    res.json({ success: true, request: newReq });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
