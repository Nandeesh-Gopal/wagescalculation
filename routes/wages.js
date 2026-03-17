const express = require('express');
const router = express.Router();
const WageRule = require('../models/WageRule');
const WageRecord = require('../models/WageRecord');
const { authMiddleware, supervisorOnly } = require('../middleware/auth');

router.use(authMiddleware);

// --- Rules (Supervisor Only) ---

// GET /api/wages/rules - Get all wage rules
router.get('/rules', async (req, res) => {
    try {
        const rules = await WageRule.find().sort({ createdAt: -1 });
        res.json(rules);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST /api/wages/rules - Create a new rule
router.post('/rules', supervisorOnly, async (req, res) => {
    try {
        const { role, baseRate, type, description } = req.body;

        // Validate required fields
        if (!role || !baseRate || !type) {
            return res.status(400).json({ message: 'Please provide role, baseRate, and type' });
        }

        const rule = new WageRule({
            role,
            baseRate,
            type,
            description
        });
        const newRule = await rule.save();
        res.status(201).json(newRule);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// --- Calculations (Supervisor Only) ---

// GET /api/wages/unpaid/:employeeId - Get unpaid completed units/hours
router.get('/unpaid/:employeeId', supervisorOnly, async (req, res) => {
    try {
        const Allocation = require('../models/Allocation');
        let employeeId = req.params.employeeId;

        // If email was passed (has @), convert to employeeId
        if (employeeId.includes('@')) {
            const User = require('../models/User');
            const employee = await User.findOne({ email: employeeId, role: 'employee' });
            if (!employee) return res.status(404).json({ message: 'Employee not found' });
            employeeId = employee._id;
        }

        const unpaidAllocations = await Allocation.find({
            employee: employeeId,
            status: 'completed',
            paymentStatus: 'unpaid'
        });

        // Calculate totals
        const totalUnits = unpaidAllocations.reduce((sum, alloc) => sum + (alloc.unitsCompleted || 0), 0);
        // Assuming hours might be tracked in annotations or if a job itself is hourly. Right now we just tally units.
        const totalHours = 0; // Implement if hourly tracking is added to allocations

        res.json({
            employeeId,
            totalUnits,
            totalHours,
            allocationIds: unpaidAllocations.map(a => a._id)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST /api/wages/calculate - Calculate wages for a period
router.post('/calculate', supervisorOnly, async (req, res) => {
    try {
        const { employeeId, email, periodStart, periodEnd, ruleId, allocationIds } = req.body;

        // Validate required fields
        if ((!employeeId && !email) || !ruleId) {
            return res.status(400).json({ message: 'Please provide employeeId or email, and ruleId' });
        }

        // Find employee if email is provided
        let targetEmployeeId = employeeId;
        if (email) {
            const User = require('../models/User');
            const employee = await User.findOne({ email, role: 'employee' });
            if (!employee) return res.status(404).json({ message: 'Employee with this email not found' });
            targetEmployeeId = employee._id;
        }

        // Find the rule to apply
        const rule = await WageRule.findById(ruleId);
        if (!rule) return res.status(404).json({ message: 'Wage rule not found' });

        let calculatedAmount = 0;
        let finalTotalUnits = 0;
        let finalTotalHours = 0;

        // Fetch unpaid allocations using provided IDs
        const Allocation = require('../models/Allocation');
        let allocationsToPay = [];

        if (allocationIds && allocationIds.length > 0) {
            allocationsToPay = await Allocation.find({
                _id: { $in: allocationIds },
                employee: targetEmployeeId,
                status: 'completed',
                paymentStatus: 'unpaid'
            });

            finalTotalUnits = allocationsToPay.reduce((sum, alloc) => sum + (alloc.unitsCompleted || 0), 0);
            finalTotalHours = 0; // if tracking hours per allocation later
        }

        if (rule.type === 'unit') {
            if (finalTotalUnits === 0) return res.status(400).json({ message: 'No unpaid completed units found for this employee' });
            calculatedAmount = finalTotalUnits * rule.baseRate;
        } else if (rule.type === 'hourly') {
            // Placeholder: for hourly, still defaulting to user input if we implement timesheets,
            // but for now, block if no hours.
            if (finalTotalHours === 0) return res.status(400).json({ message: 'No unpaid completed hours found for this employee' });
            calculatedAmount = finalTotalHours * rule.baseRate;
        } else if (rule.type === 'daily') {
            // For daily, assume 1 day if not specified, or count distinct dates in allocationsToPay
            const distinctDates = new Set(allocationsToPay.map(a => new Date(a.date).toDateString()));
            calculatedAmount = Math.max(1, distinctDates.size) * rule.baseRate;
        }

        const wageRecord = new WageRecord({
            employeeId: targetEmployeeId,
            periodStart: periodStart || new Date(),
            periodEnd: periodEnd || new Date(),
            totalUnits: finalTotalUnits,
            totalHours: finalTotalHours,
            calculatedAmount,
            ruleId,
            generatedBy: req.userId
        });

        const savedRecord = await wageRecord.save();

        // Mark all paid allocations as 'paid'
        if (allocationsToPay.length > 0) {
            await Allocation.updateMany(
                { _id: { $in: allocationsToPay.map(a => a._id) } },
                { $set: { paymentStatus: 'paid' } }
            );
        }

        res.status(201).json(savedRecord);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// --- Records ---

// GET /api/wages/my-history - Get current user's wage history
router.get('/my-history', async (req, res) => {
    try {
        const records = await WageRecord.find({ employeeId: req.userId })
            .populate('ruleId', 'role baseRate type')
            .sort({ periodStart: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /api/wages/all-records - Get all wage records (supervisor only)
router.get('/all-records', supervisorOnly, async (req, res) => {
    try {
        const records = await WageRecord.find()
            .populate('employeeId', 'name email employeeId')
            .populate('ruleId', 'role baseRate type')
            .populate('generatedBy', 'name email')
            .sort({ createdAt: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
