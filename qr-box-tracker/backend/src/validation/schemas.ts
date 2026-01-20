import Joi from 'joi';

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
  }),
  firstName: Joi.string().optional().max(50),
  lastName: Joi.string().optional().max(50),
  phone: Joi.string().optional().pattern(/^[\+]?[1-9][\d]{0,15}$/),
  role: Joi.string().valid('ADMIN', 'MANUFACTURER', 'AGENT').default('AGENT')
});

export const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required()
});

export const updateUserSchema = Joi.object({
  firstName: Joi.string().optional().max(50),
  lastName: Joi.string().optional().max(50),
  phone: Joi.string().optional().pattern(/^[\+]?[1-9][\d]{0,15}$/),
  email: Joi.string().optional().email(),
  isActive: Joi.boolean().optional()
});

// Box schemas
export const createBoxSchema = Joi.object({
  boxId: Joi.string().required().min(3).max(50).messages({
    'string.min': 'Box ID must be at least 3 characters',
    'string.max': 'Box ID must not exceed 50 characters',
    'any.required': 'Box ID is required'
  }),
  description: Joi.string().optional().max(255),
  dimensions: Joi.string().optional().max(50),
  weight: Joi.number().optional().positive(),
  material: Joi.string().optional().max(50),
  manufacturer: Joi.string().optional().max(100),
  maxUsage: Joi.number().optional().integer().min(1).default(50)
});

export const updateBoxSchema = Joi.object({
  boxId: Joi.string().optional().min(3).max(50),
  description: Joi.string().optional().max(255),
  status: Joi.string().valid('CREATED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED', 'RETIRED').optional(),
  condition: Joi.string().valid('GOOD', 'FAIR', 'DAMAGED').optional(),
  dimensions: Joi.string().optional().max(50),
  weight: Joi.number().optional().positive(),
  material: Joi.string().optional().max(50),
  manufacturer: Joi.string().optional().max(100),
  maxUsage: Joi.number().optional().integer().min(1),
  isActive: Joi.boolean().optional()
});

// Delivery schemas
export const createDeliverySchema = Joi.object({
  boxId: Joi.string().required().messages({
    'any.required': 'Box ID is required'
  }),
  deliveryAddress: Joi.string().required().max(500).messages({
    'any.required': 'Delivery address is required',
    'string.max': 'Delivery address must not exceed 500 characters'
  }),
  pickupAddress: Joi.string().optional().max(500),
  scheduledAt: Joi.date().iso().optional(),
  customerName: Joi.string().optional().max(100),
  customerPhone: Joi.string().optional().pattern(/^[\+]?[1-9][\d]{0,15}$/),
  notes: Joi.string().optional().max(1000),
  trackingNumber: Joi.string().optional().max(100)
});

export const updateDeliverySchema = Joi.object({
  status: Joi.string().valid('PENDING', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELLED').optional(),
  deliveredAt: Joi.date().iso().optional(),
  notes: Joi.string().optional().max(1000),
  customerName: Joi.string().optional().max(100),
  customerPhone: Joi.string().optional().pattern(/^[\+]?[1-9][\d]{0,15}$/),
  latitude: Joi.number().optional().min(-90).max(90),
  longitude: Joi.number().optional().min(-180).max(180)
});

export const deliveryConfirmationSchema = Joi.object({
  deliveredAt: Joi.date().iso().optional(),
  notes: Joi.string().optional().max(1000),
  latitude: Joi.number().optional().min(-90).max(90),
  longitude: Joi.number().optional().min(-180).max(180),
  customerName: Joi.string().optional().max(100)
});

// QR Code schemas
export const qrScanSchema = Joi.object({
  qrData: Joi.string().required().messages({
    'any.required': 'QR code data is required'
  }),
  latitude: Joi.number().optional().min(-90).max(90),
  longitude: Joi.number().optional().min(-180).max(180)
});

// Query parameter schemas
export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

export const boxFilterSchema = Joi.object({
  status: Joi.string().valid('CREATED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED', 'RETIRED').optional(),
  condition: Joi.string().valid('GOOD', 'FAIR', 'DAMAGED').optional(),
  manufacturer: Joi.string().optional(),
  search: Joi.string().optional()
}).concat(paginationSchema);

export const deliveryFilterSchema = Joi.object({
  status: Joi.string().valid('PENDING', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELLED').optional(),
  agentId: Joi.string().optional(),
  boxId: Joi.string().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  search: Joi.string().optional()
}).concat(paginationSchema);

export const userFilterSchema = Joi.object({
  role: Joi.string().valid('ADMIN', 'MANUFACTURER', 'AGENT').optional(),
  isActive: Joi.boolean().optional(),
  search: Joi.string().optional()
}).concat(paginationSchema);
