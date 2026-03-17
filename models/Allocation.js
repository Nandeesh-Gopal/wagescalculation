const mongoose = require('mongoose');

const allocationSchema = new mongoose.Schema({
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        required: true
    },
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['assigned', 'in-progress', 'completed', 'cancelled'],
        default: 'assigned'
    },
    unitsCompleted: {
        type: Number,
        default: 0,
        min: 0
    },
    calculatedWage: {
        type: Number,
        default: 0,
        min: 0
    },
    targetUnits: {
        type: Number,
        default: 0,
        min: 0
    },
    completedAt: {
        type: Date
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid'],
        default: 'unpaid'
    },
    notes: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

// Calculate wage before saving
allocationSchema.pre('save', async function () {
    if (this.unitsCompleted > 0) {
        const job = await mongoose.model('Job').findById(this.job);
        if (job) {
            this.calculatedWage = this.unitsCompleted * job.wagePerUnit;
        }
    }
});

module.exports = mongoose.model('Allocation', allocationSchema);
