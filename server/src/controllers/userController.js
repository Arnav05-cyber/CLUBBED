import { PrismaClient } from "@prisma/client";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

// College ID validation regex (customize based on your college format)
// Example: ABC123456 or 2024-CS-001
const COLLEGE_ID_REGEX = /^[A-Z0-9]{3,4}[0-9]{6}$|^[0-9]{4}-[A-Z]{2,4}-[0-9]{3,4}$/;

const validateCollegeId = (collegeId) => {
    return COLLEGE_ID_REGEX.test(collegeId);
}

export const signup = async (req, res) => {
    try {
        const { name, email, collegeId, password } = req.body;

        // Validate input
        if (!name || !email || !collegeId || !password) {
            return res.status(400).json({ error: "Name, email, college ID, and password are required" });
        }

        // Validate college email domain (customize for your college)
        if (!email.endsWith('@college.edu')) {
            return res.status(400).json({ 
                error: "Please use your college email address (@college.edu)" 
            });
        }

        // Validate college ID format
        if (!validateCollegeId(collegeId)) {
            return res.status(400).json({ 
                error: "Invalid college ID format. Please use your official college ID" 
            });
        }

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: email },
                    { collegeId: collegeId }
                ]
            }
        });

        if (existingUser) {
            if (existingUser.email === email) {
                return res.status(400).json({ error: "Email already registered" });
            }
            if (existingUser.collegeId === collegeId) {
                return res.status(400).json({ error: "College ID already registered" });
            }
        }

        // Validate password strength
        if (password.length < 8) {
            return res.status(400).json({ error: "Password must be at least 8 characters long" });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await prisma.user.create({
            data: {
                name,
                email,
                collegeId,
                password: hashedPassword,
                role: 'STUDENT'
            }
        });

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, collegeId: user.collegeId, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: "Account created successfully",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                collegeId: user.collegeId,
                role: user.role
            },
            token
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const signin = async (req, res) => {
    try {
        const { collegeId, password } = req.body;

        // Validate input
        if (!collegeId || !password) {
            return res.status(400).json({ error: "College ID and password are required" });
        }

        // Find user by college ID
        const user = await prisma.user.findUnique({
            where: { collegeId: collegeId }
        });

        if (!user) {
            return res.status(401).json({ error: "Invalid college ID or password" });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(403).json({ error: "Your account has been deactivated. Please contact admin." });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ error: "Invalid college ID or password" });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, collegeId: user.collegeId, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                collegeId: user.collegeId,
                role: user.role
            },
            token
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body;
        const userId = req.user.id;

        // Validate that user is updating their own profile
        if (parseInt(req.params.userId) !== userId) {
            return res.status(403).json({ error: "You can only update your own profile" });
        }

        const updateData = {};
        
        if (name) updateData.name = name;
        
        if (email) {
            // Validate college email
            if (!email.endsWith('@college.edu')) {
                return res.status(400).json({ 
                    error: "Please use your college email address (@college.edu)" 
                });
            }

            // Check if email is already taken
            const existingUser = await prisma.user.findFirst({
                where: {
                    email: email,
                    NOT: { id: userId }
                }
            });

            if (existingUser) {
                return res.status(400).json({ error: "Email already in use" });
            }

            updateData.email = email;
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                collegeId: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });

        res.json({
            message: "Profile updated successfully",
            user: updatedUser
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // Validate that user is updating their own password
        if (parseInt(req.params.userId) !== userId) {
            return res.status(403).json({ error: "You can only change your own password" });
        }

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: "Current password and new password are required" });
        }

        // Validate new password strength
        if (newPassword.length < 8) {
            return res.status(400).json({ error: "New password must be at least 8 characters long" });
        }

        // Get user
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        // Verify current password
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ error: "Current password is incorrect" });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });

        res.json({ message: "Password changed successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const deleteAccount = async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const requesterId = req.user.id;

        // Check if user is deleting their own account or is admin
        const isOwnAccount = userId === requesterId;
        const isAdmin = req.user.role === 'ADMIN';

        if (!isOwnAccount && !isAdmin) {
            return res.status(403).json({ error: "You can only delete your own account" });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Prevent deleting admin accounts unless self-deletion
        if (user.role === 'ADMIN' && !isOwnAccount) {
            return res.status(403).json({ error: "Cannot delete admin accounts" });
        }

        // Soft delete - deactivate account instead of hard delete
        await prisma.user.update({
            where: { id: userId },
            data: { isActive: false }
        });

        res.json({ 
            message: isOwnAccount 
                ? "Your account has been deactivated successfully" 
                : "User account has been deactivated successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const adminUpdateUser = async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const { name, email, role, isActive } = req.body;

        // Only admin can use this endpoint (checked by middleware)
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const updateData = {};

        if (name) updateData.name = name;
        
        if (email) {
            if (!email.endsWith('@college.edu')) {
                return res.status(400).json({ 
                    error: "Please use college email address (@college.edu)" 
                });
            }
            updateData.email = email;
        }

        if (role && ['ADMIN', 'STUDENT'].includes(role)) {
            updateData.role = role;
        }

        if (typeof isActive === 'boolean') {
            updateData.isActive = isActive;
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                collegeId: true,
                role: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });

        res.json({
            message: "User updated successfully",
            user: updatedUser
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const getAllUsers = async (req, res) => {
    try {
        // Only admin can access this (checked by middleware)
        const { role, isActive, search } = req.query;

        const where = {};

        if (role) where.role = role;
        if (isActive !== undefined) where.isActive = isActive === 'true';
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { collegeId: { contains: search, mode: 'insensitive' } }
            ];
        }

        const users = await prisma.user.findMany({
            where,
            select: {
                id: true,
                name: true,
                email: true,
                collegeId: true,
                role: true,
                isActive: true,
                createdAt: true,
                _count: {
                    select: {
                        clubs: true,
                        posts: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

export const getUserProfile = async (req, res) => {
    try {
        const userId = parseInt(req.params.userId);
        const viewerId = req.user?.id; // Optional - can be undefined if not authenticated

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                collegeId: true,
                role: true,
                isActive: true,
                createdAt: true,
                clubs: {
                    include: {
                        club: {
                            select: {
                                id: true,
                                name: true,
                                description: true,
                                logoUrl: true,
                                subscriptionStatus: true
                            }
                        }
                    }
                },
                createdClubs: {
                    select: {
                        id: true,
                        name: true,
                        logoUrl: true,
                        createdAt: true,
                        subscriptionStatus: true,
                        _count: {
                            select: {
                                memberships: true
                            }
                        }
                    }
                },
                posts: {
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        club: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 10
                },
                _count: {
                    select: {
                        posts: true,
                        createdClubs: true,
                        clubs: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!user.isActive) {
            return res.status(403).json({ error: "This account is deactivated" });
        }

        // Format clubs with positions
        const clubMemberships = user.clubs.map(membership => ({
            clubId: membership.club.id,
            clubName: membership.club.name,
            clubLogo: membership.club.logoUrl,
            clubDescription: membership.club.description,
            position: membership.role,
            permissions: {
                canUpdateClub: membership.canUpdateClub,
                canManageEvents: membership.canManageEvents,
                canManagePosts: membership.canManagePosts,
                canReviewEnrollments: membership.canReviewEnrollments
            },
            subscriptionStatus: membership.club.subscriptionStatus
        }));

        // Check if viewer is viewing their own profile
        const isOwnProfile = viewerId === userId;

        const profileData = {
            id: user.id,
            name: user.name,
            collegeId: user.collegeId,
            role: user.role,
            createdAt: user.createdAt,
            isOwnProfile: isOwnProfile,
            stats: {
                totalClubs: user._count.clubs,
                totalPosts: user._count.posts,
                clubsCreated: user._count.createdClubs
            },
            clubMemberships: clubMemberships,
            createdClubs: user.createdClubs.map(club => ({
                id: club.id,
                name: club.name,
                logoUrl: club.logoUrl,
                createdAt: club.createdAt,
                subscriptionStatus: club.subscriptionStatus,
                totalMembers: club._count.memberships
            })),
            recentPosts: user.posts
        };

        // Include email only if viewing own profile
        if (isOwnProfile) {
            profileData.email = user.email;
        }

        res.json(profileData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}
