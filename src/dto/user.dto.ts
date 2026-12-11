
import Joi from 'joi';

// CREATE USER (ADMIN)
export const createUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.min': 'Name must be at least 2 characters',
            'string.max': 'Name must not exceed 100 characters',
            'any.required': 'Name is required',
        }),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'Email is required',
        }),

    password: Joi.string()
        .min(8)
        .max(50)
        .pattern(new RegExp('^(?=.*[A-Za-z])(?=.*\\d)'))
        .required()
        .messages({
            'string.min': 'Password must be at least 8 characters',
            'string.max': 'Password must not exceed 50 characters',
            'string.pattern.base':
                'Password must contain at least one letter and one number',
            'any.required': 'Password is required',
        }),

    age: Joi.number()
        .integer()
        .min(13)
        .max(120)
        .optional(),

    role: Joi.string()
        .valid('admin', 'user')
        .default('user'),
});

// UPDATE USER (ADMIN)
export const updateUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } }),

    age: Joi.number()
        .integer()
        .min(13)
        .max(120),

    role: Joi.string()
        .valid('admin', 'user'),

    isActive: Joi.boolean(),
}).min(1);

// USER ID PARAMETER
export const idParamSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .required(),
});

// PAGINATION
export const paginationQuerySchema = Joi.object({
    page: Joi.number()
        .integer()
        .min(1)
        .default(1),

    limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(10),

    sort: Joi.string()
        .valid('createdAt', 'updatedAt', 'name', 'email')
        .default('createdAt'),

    order: Joi.string()
        .valid('ASC', 'DESC')
        .default('DESC'),
});
