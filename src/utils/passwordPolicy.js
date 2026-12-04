export const getPasswordRequirements = (password = '') => [
  { valid: password.length >= 8, message: 'at least 8 characters' },
  { valid: /[A-Z]/.test(password), message: 'at least one uppercase letter (A-Z)' },
  { valid: /[a-z]/.test(password), message: 'at least one lowercase letter (a-z)' },
  { valid: /[0-9]/.test(password), message: 'at least one number (0–9)' },
  { valid: /[^A-Za-z0-9\s]/.test(password), message: 'at least one special character (e.g., !@#$%^&*)' }
];

export const getPasswordError = (password) => {
  const unmet = getPasswordRequirements(password).filter((requirement) => !requirement.valid);
  return unmet.length ? `Password must contain ${unmet.map((requirement) => requirement.message).join(', ')}.` : '';
};

export const PASSWORD_HELPER_TEXT = 'At least 8 characters, including uppercase, lowercase, a number, and a special character.';
