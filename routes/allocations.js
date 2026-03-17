const express = require('express');
const router = express.Router();
const { authMiddleware, supervisorOnly, employeeOnly } = require('../middleware/auth');
const Allocation = require('../models/Allocation');
const Job = require('../models/Job');
const User = require('../models/User');

// Get all allocations (supervisor can see all, employee only their own)
router.get('/', authMiddleware, async (req, res) => {
    try {
        let query = {};

        if (req.userRole === 'employee') {
            query.employee = req.userId;
        }

        const allocations = await Allocation.find(query)
            .populate('job')
            .populate('employee', 'name email employeeId contact')
            .populate('assignedBy', 'name email')
            .sort({ createdAt: -1 });

        res.json(allocations);
    } catch (error) {
        console.error('Get allocations error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get today's allocations for employee
router.get('/my-today', authMiddleware, employeeOnly, async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const allocations = await Allocation.find({
            employee: req.userId,
            date: { $gte: today, $lt: tomorrow }
        })
            .populate('job')
            .populate('assignedBy', 'name email')
            .sort({ createdAt: -1 });

        res.json(allocations);
    } catch (error) {
        console.error('Get today allocations error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get single allocation by ID
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const allocation = await Allocation.findById(req.params.id)
            .populate('job')
            .populate('employee', 'name email employeeId contact')
            .populate('assignedBy', 'name email');

        if (!allocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        // Employees can only view their own allocations
        if (req.userRole === 'employee' && allocation.employee._id.toString() !== req.userId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(allocation);
    } catch (error) {
        console.error('Get allocation error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create new allocation (supervisor only)
router.post('/', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const { jobId, employeeId, date, notes } = req.body;

        // Validate required fields
        if (!jobId || !employeeId) {
            return res.status(400).json({
                message: 'Please provide job and employee'
            });
        }

        // Verify job exists
        const job = await Job.findById(jobId);
        if (!job || !job.isActive) {
            return res.status(404).json({ message: 'Job not found or inactive' });
        }

        // Verify employee exists
        const employee = await User.findOne({ _id: employeeId, role: 'employee' });
        if (!employee || !employee.isActive) {
            return res.status(404).json({ message: 'Employee not found or inactive' });
        }

        // Create allocation
        const allocation = new Allocation({
            job: jobId,
            employee: employeeId,
            assignedBy: req.userId,
            date: date || new Date(),
            targetUnits: req.body.targetUnits || job.targetCount || 0,
            notes
        });

        await allocation.save();
        await allocation.populate('job');
        await allocation.populate('employee', 'name email employeeId contact');
        await allocation.populate('assignedBy', 'name email');

        // Remove job from the available jobs list after allocation
        await Job.findByIdAndUpdate(jobId, { isActive: false });

        res.status(201).json({
            message: 'Job allocated successfully',
            allocation
        });
    } catch (error) {
        console.error('Create allocation error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update allocation status and units completed (employee can update their own)
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { status, unitsCompleted, completedCount, notes } = req.body;

        const allocation = await Allocation.findById(req.params.id);

        if (!allocation) {
            return res.status(404).json({ message: 'Allocation not found' });
        }

        // Employees can only update their own allocations
        if (req.userRole === 'employee' && allocation.employee.toString() !== req.userId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Update fields
        if (status) {
            allocation.status = status;
            if (status === 'completed') {
                allocation.completedAt = new Date();
            }
        }
        // Support both completedCount (from frontend) and unitsCompleted
        const unitsToSet = completedCount !== undefined ? completedCount : unitsCompleted;
        if (unitsToSet !== undefined) {
            allocation.unitsCompleted = unitsToSet;
        }
        if (notes !== undefined) {
            allocation.notes = notes;
        }
        if (req.body.targetUnits !== undefined) {
            allocation.targetUnits = req.body.targetUnits;
        }

        await allocation.save();
        await allocation.populate('job');
        await allocation.populate('employee', 'name email employeeId contact');
        await allocation.populate('assignedBy', 'name email');

        // Auto-create WageRecord when work is completed
        if (status === 'completed' && allocation.calculatedWage > 0 && allocation.paymentStatus !== 'paid') {
            try {
                const WageRecord = require('../models/WageRecord');
                const now = new Date();
                const wageRecord = new WageRecord({
                    employeeId: allocation.employee._id || allocation.employee,
                    periodStart: now,
                    periodEnd: now,
                    totalUnits: allocation.unitsCompleted,
                    totalHours: 0,
                    calculatedAmount: allocation.calculatedWage,
                    status: 'paid',
                    generatedBy: req.userId
                });
                await wageRecord.save();

                // Mark allocation as paid
                allocation.paymentStatus = 'paid';
                await allocation.save();

                console.log(`✅ Auto wage record created for allocation ${allocation._id}: ₹${allocation.calculatedWage}`);
            } catch (wageErr) {
                // Don't fail the whole request if wage record creation fails
                console.error('Auto wage record creation error:', wageErr);
            }
        }

        res.json({
            message: 'Allocation updated successfully',
            allocation,
            wageAutoRecorded: status === 'completed' && allocation.calculatedWage > 0
        });
    } catch (error) {
        console.error('Update allocation error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all completed allocations (supervisor only)
router.get('/completed', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const completedAllocations = await Allocation.find({ status: 'completed' })
            .populate('job')
            .populate('employee', 'name email employeeId contact')
            .populate('assignedBy', 'name email')
            .sort({ completedAt: -1 });

        res.json(completedAllocations);
    } catch (error) {
        console.error('Get completed allocations error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get allocation statistics (supervisor only)
router.get('/stats/overview', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const User = require('../models/User');
        const Job = require('../models/Job');

        // Get total employees
        const totalEmployees = await User.countDocuments({ role: 'employee', isActive: true });

        // Get active jobs
        const activeJobs = await Job.countDocuments({ isActive: true });

        // Get completed today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const completedToday = await Allocation.countDocuments({
            status: 'completed',
            completedAt: { $gte: today, $lt: tomorrow }
        });

        // Get pending allocations (assigned but not completed)
        const pendingAllocations = await Allocation.countDocuments({
            status: { $in: ['assigned', 'in-progress'] }
        });

        // Get total wages paid
        const WageRecord = require('../models/WageRecord');
        const wageStats = await WageRecord.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: '$calculatedAmount' }
                }
            }
        ]);
        const totalWagesPaid = wageStats.length > 0 ? wageStats[0].total : 0;

        res.json({
            totalEmployees,
            activeJobs,
            completedToday,
            pendingAllocations,
            totalWagesPaid
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
