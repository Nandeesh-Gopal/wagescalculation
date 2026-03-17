const mongoose = require('mongoose');

const wageRecordSchema = new mongoose.Schema({
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    periodStart: {
        type: Date,
        required: true
    },
    periodEnd: {
        type: Date,
        required: true
    },
    totalHours: {
        type: Number,
        default: 0
    },
    totalUnits: {
        type: Number,
        default: 0
    },
    calculatedAmount: {
        type: Number,
        required: true
    },
    ruleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WageRule'
    },
    status: {
        type: String,
        enum: ['pending', 'processed', 'paid'],
        default: 'pending'
    },
    generatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User' // Supervisor who triggered the calculation
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WageRecord', wageRecordSchema);
