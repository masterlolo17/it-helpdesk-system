const bcrypt = require('bcrypt');
const db = require('./config/db');
const { getPasswordError } = require('./utils/passwordPolicy');

async function createAdmin() {
    const initialAdminName = process.env.INITIAL_ADMIN_NAME;
    const initialAdminUsername = process.env.INITIAL_ADMIN_USERNAME;
    const initialAdminEmployeeId = process.env.INITIAL_ADMIN_EMPLOYEE_ID;
    const plainPassword = process.env.INITIAL_ADMIN_PASSWORD;
    const requiredSeedValues = [
        initialAdminName,
        initialAdminUsername,
        initialAdminEmployeeId,
        plainPassword,
    ];
    if (!requiredSeedValues.every((value) => typeof value === 'string' && value.trim().length > 0)) {
        console.error('Cannot create the initial administrator: set all INITIAL_ADMIN_* variables in the backend .env file.');
        process.exit(1);
    }
    const passwordError = getPasswordError(plainPassword);
    if (passwordError) {
        console.error(`Cannot create the initial administrator: INITIAL_ADMIN_PASSWORD does not meet the requirements. ${passwordError}`);
        process.exit(1);
    }
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    try {
        await db.query(
            `INSERT INTO users (full_name, username, employee_id, password_hash, role, must_change_password)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                initialAdminName,
                initialAdminUsername,
                initialAdminEmployeeId,
                hashedPassword,
                'admin',
                false
            ]
        );
        console.log('✅ Admin account created successfully!');
    } catch (err) {
        console.error('❌ Error creating admin:', err.message);
    }
    process.exit();
}

createAdmin();
