import { z } from 'zod';


export const signupSchema = z.object({
  email: z.string().email({ message: 'Invalid email format.' }),
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password must be at most 100 characters long'),
  pseudo: z.string()
    .min(3, 'Pseudo must be at least 3 characters long')
    .max(20, 'Pseudo must be at most 20 characters long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Pseudo can only contain letters, numbers, underscores and hyphens'),
  favorite_language: z.string().default('en').optional(),
});



export const loginSchema = z.object({
  login: z.string().min(3, 'Email or pseudo is required'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});
