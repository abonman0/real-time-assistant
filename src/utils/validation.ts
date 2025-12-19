// Form validation utilities

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export const validateEmail = (email: string): ValidationResult => {
  const errors: string[] = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email) {
    errors.push('Email is required');
  } else if (!emailRegex.test(email)) {
    errors.push('Please enter a valid email address');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePassword = (password: string, language: 'en' | 'tr' = 'en'): ValidationResult => {
  const errors: string[] = [];
  
  const messages = {
    en: {
      required: 'Password is required',
      minLength: 'Password must be at least 8 characters long',
      uppercase: 'Password must contain at least one uppercase letter',
      lowercase: 'Password must contain at least one lowercase letter',
      number: 'Password must contain at least one number',
      special: 'Password must contain at least one special character (!@#$%^&*)',
    },
    tr: {
      required: 'Şifre gereklidir',
      minLength: 'Şifre en az 8 karakter olmalıdır',
      uppercase: 'Şifre en az bir büyük harf içermelidir',
      lowercase: 'Şifre en az bir küçük harf içermelidir',
      number: 'Şifre en az bir rakam içermelidir',
      special: 'Şifre en az bir özel karakter içermelidir (!@#$%^&*)',
    }
  };

  const t = messages[language];

  if (!password) {
    errors.push(t.required);
    return { isValid: false, errors };
  }

  if (password.length < 8) {
    errors.push(t.minLength);
  }

  if (!/[A-Z]/.test(password)) {
    errors.push(t.uppercase);
  }

  if (!/[a-z]/.test(password)) {
    errors.push(t.lowercase);
  }

  if (!/[0-9]/.test(password)) {
    errors.push(t.number);
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push(t.special);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateName = (name: string): ValidationResult => {
  const errors: string[] = [];

  if (!name) {
    errors.push('Name is required');
  } else if (name.length < 2) {
    errors.push('Name must be at least 2 characters long');
  } else if (!/^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/.test(name)) {
    errors.push('Name can only contain letters and spaces');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePasswordMatch = (password: string, confirmPassword: string, language: 'en' | 'tr' = 'en'): ValidationResult => {
  const errors: string[] = [];

  if (password !== confirmPassword) {
    errors.push(language === 'en' ? 'Passwords do not match' : 'Şifreler eşleşmiyor');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};
