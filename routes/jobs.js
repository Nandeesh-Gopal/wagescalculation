const express = require('express');
const router = express.Router();
const { authMiddleware, supervisorOnly } = require('../middleware/auth');
const Job = require('../models/Job');

// Get all jobs
router.get('/', authMiddleware, async (req, res) => {
    try {
        const jobs = await Job.find({ isActive: true })
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });
        res.json(jobs);
    } catch (error) {
        console.error('Get jobs error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get single job by ID
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('createdBy', 'name email');

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }
        res.json(job);
    } catch (error) {
        console.error('Get job error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create new job (supervisor only)
router.post('/', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const { title, description, targetCount, wagePerUnit, location } = req.body;

        // Validate required fields
        if (!title || !description || !targetCount || !wagePerUnit || !location) {
            return res.status(400).json({
                message: 'Please provide all required fields'
            });
        }

        // Validate location (only address is required now)
        if (!location || !location.address) {
            return res.status(400).json({
                message: 'Location must include an address'
            });
        }

        // Keep lat/lng if provided, otherwise default/omit
        const normalizedLocation = {
            lat: location.lat || location.latitude,
            lng: location.lng || location.longitude,
            address: location.address
        };

        // Create new job
        const job = new Job({
            title,
            description,
            targetCount,
            wagePerUnit,
            location: normalizedLocation,
            createdBy: req.userId
        });

        await job.save();
        await job.populate('createdBy', 'name email');

        res.status(201).json({
            message: 'Job created successfully',
            job
        });
    } catch (error) {
        console.error('Create job error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update job (supervisor only)
router.put('/:id', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const { title, description, targetCount, wagePerUnit, location, isActive } = req.body;

        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        // Update fields
        if (title) job.title = title;
        if (description) job.description = description;
        if (targetCount !== undefined) job.targetCount = targetCount;
        if (wagePerUnit !== undefined) job.wagePerUnit = wagePerUnit;
        if (location) {
            // Keep what is provided, but ensure we keep updating address
            if (location.address) {
                job.location = {
                    lat: location.lat || location.latitude || job.location?.lat,
                    lng: location.lng || location.longitude || job.location?.lng,
                    address: location.address
                };
            }
        }
        if (isActive !== undefined) job.isActive = isActive;

        await job.save();
        await job.populate('createdBy', 'name email');

        res.json({
            message: 'Job updated successfully',
            job
        });
    } catch (error) {
        console.error('Update job error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete job (supervisor only)
router.delete('/:id', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        job.isActive = false;
        await job.save();

        res.json({ message: 'Job deleted successfully' });
    } catch (error) {
        console.error('Delete job error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
