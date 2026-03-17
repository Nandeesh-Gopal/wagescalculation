const mongoose = require('mongoose');

const wageRuleSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['supervisor', 'employee'], // Add other roles if needed
        required: true
    },
    baseRate: {
        type: Number,
        required: true
    },
    type: {
        type: String,
        enum: ['hourly', 'daily', 'unit'],
        required: true
    },
    overtimeMultiplier: {
        type: Number,
        default: 1.5
    },
    description: String
}, {
    timestamps: true
});

module.exports = mongoose.model('WageRule', wageRuleSchema);
