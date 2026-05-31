const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    executor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action: {
        type: String,
        required: true
    },
    targetEntity: {
        type: String,
        required: true
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId
    },
    details: {
        type: String,
        default: ''
    },
    ipAddress: {
        type: String,
        default: ''
    }
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
