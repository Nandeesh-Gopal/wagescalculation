const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const createSupervisor = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');

        // Check if supervisor already exists
        const existing = await User.findOne({ role: 'supervisor' });
        if (existing) {
            console.log('⚠️  Supervisor already exists:', existing.email);
            process.exit(0);
        }

        // Create supervisor
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('admin123', salt);

        const supervisor = new User({
            name: 'Admin Supervisor',
            email: 'admin@gopalexports.com',
            password: hashedPassword,
            role: 'supervisor',
            contact: '+91 9876543210'
        });

        await supervisor.save();
        console.log('✅ Supervisor created successfully');
        console.log('📧 Email:', supervisor.email);
        console.log('🔑 Password: admin123');
        console.log('\n⚠️  Please change the password after first login');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
};

createSupervisor();
