import Joi from 'joi';

// RFID Scan schemas
export const createScanSchema = Joi.object({
  boxId: Joi.string().required().messages({
    'string.empty': 'Box ID is required',
    'any.required': 'Box ID is required'
  }),
  status: Joi.string().valid('IN', 'OUT', 'DAMAGED').required().messages({
    'any.only': 'Status must be one of: IN, OUT, DAMAGED',
    'any.required': 'Status is required'
  }),
  locationId: Joi.string().optional(),
  notes: Joi.string().max(500).optional(),
  scanTime: Joi.date().iso().optional()
});

export const updateScanSchema = Joi.object({
  status: Joi.string().valid('IN', 'OUT', 'DAMAGED').optional(),
  locationId: Joi.string().optional(),
  notes: Joi.string().max(500).optional()
});

// Box schemas
export const createBoxSchema = Joi.object({
  boxId: Joi.string().required().pattern(/^BOX-\d{4}$/).messages({
    'string.pattern.base': 'Box ID must follow format BOX-XXXX (e.g., BOX-1001)',
    'any.required': 'Box ID is required'
  }),
  description: Joi.string().max(255).optional()
});

export const updateBoxSchema = Joi.object({
  boxId: Joi.string().pattern(/^BOX-\d{4}$/).optional(),
  description: Joi.string().max(255).optional(),
  isActive: Joi.boolean().optional()
});

// Location schemas
export const createLocationSchema = Joi.object({
  name: Joi.string().required().min(2).max(100).messages({
    'string.min': 'Location name must be at least 2 characters',
    'string.max': 'Location name must not exceed 100 characters',
    'any.required': 'Location name is required'
  }),
  description: Joi.string().max(255).optional()
});

export const updateLocationSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  description: Joi.string().max(255).optional(),
  isActive: Joi.boolean().optional()
});

// User schemas
export const registerSchema = Joi.object({
  username: Joi.string().required().min(3).max(30).alphanum().messages({
    'string.min': 'Username must be at least 3 characters',
    'string.max': 'Username must not exceed 30 characters',
    'string.alphanum': 'Username must contain only letters and numbers',
    'any.required': 'Username is required'
  }),
  email: Joi.string().required().email().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  password: Joi.string().required().min(6).messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required'
  })
});

export const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required()
});

// Query parameter schemas
export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

export const scanFilterSchema = Joi.object({
  status: Joi.string().valid('IN', 'OUT', 'DAMAGED').optional(),
  boxId: Joi.string().optional(),
  locationId: Joi.string().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional()
}).concat(paginationSchema);
