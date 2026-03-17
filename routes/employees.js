const express = require('express');
const router = express.Router();
const { authMiddleware, supervisorOnly } = require('../middleware/auth');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Get all employees (supervisor only)
router.get('/', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const employees = await User.find({ role: 'employee' })
            .select('-password')
            .sort({ createdAt: -1 });
        res.json(employees);
    } catch (error) {
        console.error('Get employees error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get single employee by ID (supervisor only)
router.get('/:id', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const employee = await User.findOne({
            _id: req.params.id,
            role: 'employee'
        }).select('-password');

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        res.json(employee);
    } catch (error) {
        console.error('Get employee error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create new employee (supervisor only)
router.post('/', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const { name, email, password, contact, employeeId } = req.body;

        // Validate required fields
        if (!name || !email || !password || !employeeId) {
            return res.status(400).json({
                message: 'Please provide name, email, password, and employee ID'
            });
        }

        // Check if email or employeeId already exists
        const existing = await User.findOne({
            $or: [{ email }, { employeeId }]
        });

        if (existing) {
            return res.status(400).json({
                message: 'Employee with this email or ID already exists'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new employee
        const employee = new User({
            name,
            email,
            password: hashedPassword,
            role: 'employee',
            contact,
            employeeId
        });

        await employee.save();

        // Return employee without password
        const employeeData = employee.toObject();
        delete employeeData.password;

        res.status(201).json({
            message: 'Employee created successfully',
            employee: employeeData
        });
    } catch (error) {
        console.error('Create employee error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update employee (supervisor only)
router.put('/:id', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const { name, email, contact, isActive } = req.body;

        const employee = await User.findOne({
            _id: req.params.id,
            role: 'employee'
        });

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Update fields
        if (name) employee.name = name;
        if (email) employee.email = email;
        if (contact !== undefined) employee.contact = contact;
        if (isActive !== undefined) employee.isActive = isActive;

        await employee.save();

        const employeeData = employee.toObject();
        delete employeeData.password;

        res.json({
            message: 'Employee updated successfully',
            employee: employeeData
        });
    } catch (error) {
        console.error('Update employee error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete (deactivate) employee (supervisor only)
router.delete('/:id', authMiddleware, supervisorOnly, async (req, res) => {
    try {
        const employee = await User.findOne({
            _id: req.params.id,
            role: 'employee'
        });

        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        employee.isActive = false;
        await employee.save();

        res.json({ message: 'Employee deactivated successfully' });
    } catch (error) {
        console.error('Delete employee error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
