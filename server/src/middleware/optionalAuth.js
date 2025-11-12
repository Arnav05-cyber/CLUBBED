import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Optional authentication - sets req.user if token is valid, but doesn't fail if no token
export const optionalAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            // No token provided, continue without user
            req.user = null;
            return next();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });

        if (user) {
            req.user = user;
        } else {
            req.user = null;
        }

        next();
    } catch (error) {
        // Token invalid or expired, continue without user
        req.user = null;
        next();
    }
}
