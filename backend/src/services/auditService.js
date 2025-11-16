const AuditEntry = require("../models/AuditEntry");

async function logAudit(actorId, action, meta = {}) {
  try {
    await AuditEntry.create({ actor: actorId, action, meta });
  } catch (err) {
    console.error("Audit log failed:", err);
  }
}

module.exports = { logAudit };
