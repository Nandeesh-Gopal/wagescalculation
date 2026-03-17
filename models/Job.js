const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    targetCount: {
        type: Number,
        required: true,
        min: 0
    },
    wagePerUnit: {
        type: Number,
        required: true,
        min: 0
    },
    location: {
        lat: {
            type: Number,
            required: false // Made optional, using address only
        },
        lng: {
            type: Number,
            required: false // Made optional, using address only
        },
        address: {
            type: String,
            required: true
        }
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Job', jobSchema);
