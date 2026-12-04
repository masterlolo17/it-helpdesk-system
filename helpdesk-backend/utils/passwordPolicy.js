const PASSWORD_REQUIREMENTS = [
    { test: (password) => password.length >= 8, message: 'at least 8 characters' },
    { test: (password) => /[A-Z]/.test(password), message: 'at least one uppercase letter (A-Z)' },
    { test: (password) => /[a-z]/.test(password), message: 'at least one lowercase letter (a-z)' },
    { test: (password) => /[0-9]/.test(password), message: 'at least one number (0-9)' },
    { test: (password) => /[^A-Za-z0-9\s]/.test(password), message: 'at least one special character (e.g., !@#$%^&*)' },
];

function getPasswordError(password) {
    const unmet = PASSWORD_REQUIREMENTS.filter(({ test }) => !test(password));
    return unmet.length ? `Password must contain ${unmet.map(({ message }) => message).join(', ')}.` : null;
}

module.exports = { getPasswordError };
