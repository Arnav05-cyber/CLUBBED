import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const authenticate = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1]; // Bearer <token>

        if (!token) {
            return res.status(401).json({ error: "Authentication required" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });

        if (!user) {
            return res.status(401).json({ error: "User not found" });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: "Invalid token" });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: "Token expired" });
        }
        return res.status(500).json({ error: error.message });
    }
}

export const isAdmin = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Authentication required" });
        }

        if (req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: "Admin access required" });
        }

        next();
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

export const isClubMember = async (req, res, next) => {
    try {
        const clubId = parseInt(req.params.clubId);
        const userId = req.user.id;

        const membership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: clubId
            }
        });

        if (!membership) {
            return res.status(403).json({ error: "You are not a member of this club" });
        }

        req.membership = membership;
        next();
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}

export const hasClubPermission = (permission) => {
    return async (req, res, next) => {
        try {
            if (!req.membership) {
                return res.status(403).json({ error: "Membership verification required" });
            }

            const { role } = req.membership;
            
            // President and VP have all permissions
            if (['PRESIDENT', 'VICE_PRESIDENT'].includes(role)) {
                return next();
            }

            // Check specific permission
            if (!req.membership[permission]) {
                return res.status(403).json({ 
                    error: `You don't have permission to perform this action`,
                    requiredPermission: permission 
                });
            }

            next();
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    }
}

export const isClubLeadership = async (req, res, next) => {
    try {
        if (!req.membership) {
            return res.status(403).json({ error: "Membership verification required" });
        }

        const leadershipRoles = ['PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER'];
        
        if (!leadershipRoles.includes(req.membership.role)) {
            return res.status(403).json({ error: "Leadership role required" });
        }

        next();
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
