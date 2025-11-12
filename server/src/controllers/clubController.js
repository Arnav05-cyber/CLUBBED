import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const getAllClubs = async (req, res) => {
    try {
        const clubs = await prisma.club.findMany();
        res.json(clubs);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const viewClub = async (req, res) => {
    try {
        const { id } = req.params;
        const clubId = parseInt(id);

        const club = await prisma.club.findUnique({
            where: { id: clubId },
            include: {
                memberships: {
                    include: {
                        user: true
                    }
                },
                events: {
                    where: {
                        date: { lt: new Date() }
                    },
                    orderBy: { date: 'desc' }
                }
            }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Get top contributors (users with most posts in this club)
        const topContributors = await prisma.user.findMany({
            where: {
                posts: {
                    some: { clubId: clubId }
                }
            },
            select: {
                id: true,
                name: true,
                _count: {
                    select: {
                        posts: {
                            where: { clubId: clubId }
                        }
                    }
                }
            },
            orderBy: {
                posts: {
                    _count: 'desc'
                }
            },
            take: 5
        });

        res.json({
            id: club.id,
            name: club.name,
            description: club.description,
            logoUrl: club.logoUrl,
            totalMembers: club.memberships.length,
            pastEvents: club.events,
            topContributors: topContributors.map(user => ({
                id: user.id,
                name: user.name,
                postCount: user._count.posts
            }))
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const requestClubCreation = async (req, res) => {
    try {
        const { name, description, logoUrl } = req.body;
        const userId = req.user.id; // Assumes auth middleware sets req.user

        const clubRequest = await prisma.clubRequest.create({
            data: {
                name,
                description,
                logoUrl,
                requestedBy: userId
            }
        });

        res.status(201).json({
            message: "Club creation request submitted successfully",
            request: clubRequest
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const approveClubRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { approved } = req.body; // true or false
        const adminId = req.user.id;

        // Check if user is admin
        const admin = await prisma.user.findUnique({
            where: { id: adminId }
        });

        if (!admin || admin.role !== 'ADMIN') {
            return res.status(403).json({ error: "Only admins can review club requests" });
        }

        const clubRequest = await prisma.clubRequest.findUnique({
            where: { id: parseInt(requestId) }
        });

        if (!clubRequest) {
            return res.status(404).json({ error: "Club request not found" });
        }

        if (clubRequest.status !== 'PENDING') {
            return res.status(400).json({ error: "This request has already been reviewed" });
        }

        // Update request status
        const updatedRequest = await prisma.clubRequest.update({
            where: { id: parseInt(requestId) },
            data: {
                status: approved ? 'APPROVED' : 'REJECTED',
                reviewedBy: adminId,
                reviewedAt: new Date()
            }
        });

        // If approved, create the club with PENDING_PAYMENT status
        let club = null;
        if (approved) {
            club = await prisma.club.create({
                data: {
                    name: clubRequest.name,
                    description: clubRequest.description,
                    logoUrl: clubRequest.logoUrl,
                    createdBy: clubRequest.requestedBy,
                    approved: true,
                    subscriptionStatus: 'PENDING_PAYMENT'
                }
            });
        }

        res.json({
            message: approved
                ? "Club request approved. Please complete payment to activate the club."
                : "Club request rejected",
            request: updatedRequest,
            club: club,
            nextStep: approved ? "Complete payment to activate subscription" : null
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const getPendingClubRequests = async (req, res) => {
    try {
        const adminId = req.user.id;

        // Check if user is admin
        const admin = await prisma.user.findUnique({
            where: { id: adminId }
        });

        if (!admin || admin.role !== 'ADMIN') {
            return res.status(403).json({ error: "Only admins can view club requests" });
        }

        const requests = await prisma.clubRequest.findMany({
            where: { status: 'PENDING' },
            include: {
                requester: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}
export const toggleEnrollment = async (req, res) => {
    try {
        const { clubId } = req.params;
        const { enrollmentOpen } = req.body;
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) },
            include: {
                memberships: {
                    where: { userId: userId }
                }
            }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if user is president or vice president
        const membership = club.memberships[0];
        if (!membership || !['PRESIDENT', 'VICE_PRESIDENT'].includes(membership.role)) {
            return res.status(403).json({ error: "Only president or vice president can toggle enrollment" });
        }

        const updatedClub = await prisma.club.update({
            where: { id: parseInt(clubId) },
            data: { enrollmentOpen: enrollmentOpen }
        });

        res.json({
            message: `Enrollment ${enrollmentOpen ? 'opened' : 'closed'} successfully`,
            club: updatedClub
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const submitEnrollmentRequest = async (req, res) => {
    try {
        const { clubId } = req.params;
        const { formData } = req.body; // Form data as JSON object
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        if (!club.enrollmentOpen) {
            return res.status(400).json({ error: "Enrollment is currently closed for this club" });
        }

        // Check if user is already a member
        const existingMembership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId)
            }
        });

        if (existingMembership) {
            return res.status(400).json({ error: "You are already a member of this club" });
        }

        // Check if user already has a pending request
        const existingRequest = await prisma.enrollmentRequest.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId),
                status: 'PENDING'
            }
        });

        if (existingRequest) {
            return res.status(400).json({ error: "You already have a pending enrollment request" });
        }

        const enrollmentRequest = await prisma.enrollmentRequest.create({
            data: {
                userId: userId,
                clubId: parseInt(clubId),
                formData: formData
            }
        });

        res.status(201).json({
            message: "Enrollment request submitted successfully",
            request: enrollmentRequest
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const getPendingEnrollments = async (req, res) => {
    try {
        const { clubId } = req.params;
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) },
            include: {
                memberships: {
                    where: { userId: userId }
                }
            }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if user has permission (President, VP, Secretary, or Treasurer)
        const membership = club.memberships[0];
        if (!membership || !['PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER'].includes(membership.role)) {
            return res.status(403).json({ error: "You don't have permission to view enrollment requests" });
        }

        const requests = await prisma.enrollmentRequest.findMany({
            where: {
                clubId: parseInt(clubId),
                status: 'PENDING'
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const reviewEnrollmentRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { approved } = req.body; // true or false
        const reviewerId = req.user.id;

        const enrollmentRequest = await prisma.enrollmentRequest.findUnique({
            where: { id: parseInt(requestId) },
            include: {
                club: {
                    include: {
                        memberships: {
                            where: { userId: reviewerId }
                        }
                    }
                }
            }
        });

        if (!enrollmentRequest) {
            return res.status(404).json({ error: "Enrollment request not found" });
        }

        if (enrollmentRequest.status !== 'PENDING') {
            return res.status(400).json({ error: "This request has already been reviewed" });
        }

        // Check if reviewer has permission
        const membership = enrollmentRequest.club.memberships[0];
        if (!membership || !['PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER'].includes(membership.role)) {
            return res.status(403).json({ error: "You don't have permission to review enrollment requests" });
        }

        // Update enrollment request
        const updatedRequest = await prisma.enrollmentRequest.update({
            where: { id: parseInt(requestId) },
            data: {
                status: approved ? 'APPROVED' : 'REJECTED',
                reviewedBy: reviewerId,
                reviewedAt: new Date()
            }
        });

        // If approved, create membership
        let membership_created = null;
        if (approved) {
            membership_created = await prisma.membership.create({
                data: {
                    userId: enrollmentRequest.userId,
                    clubId: enrollmentRequest.clubId,
                    role: 'MEMBER'
                }
            });
        }

        res.json({
            message: approved ? "Enrollment approved and member added" : "Enrollment rejected",
            request: updatedRequest,
            membership: membership_created
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const requestClubDeletion = async (req, res) => {
    try {
        const { clubId } = req.params;
        const { reason } = req.body;
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if user is the club creator
        if (club.createdBy !== userId) {
            return res.status(403).json({ error: "Only the club creator can request deletion" });
        }

        // Check if there's already a pending deletion request
        const existingRequest = await prisma.clubDeletionRequest.findFirst({
            where: {
                clubId: parseInt(clubId),
                status: 'PENDING'
            }
        });

        if (existingRequest) {
            return res.status(400).json({ error: "A deletion request is already pending for this club" });
        }

        const deletionRequest = await prisma.clubDeletionRequest.create({
            data: {
                clubId: parseInt(clubId),
                clubName: club.name,
                reason: reason,
                requestedBy: userId
            }
        });

        res.status(201).json({
            message: "Club deletion request submitted successfully",
            request: deletionRequest
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const getPendingDeletionRequests = async (req, res) => {
    try {
        const adminId = req.user.id;

        // Check if user is admin
        const admin = await prisma.user.findUnique({
            where: { id: adminId }
        });

        if (!admin || admin.role !== 'ADMIN') {
            return res.status(403).json({ error: "Only admins can view deletion requests" });
        }

        const requests = await prisma.clubDeletionRequest.findMany({
            where: { status: 'PENDING' },
            include: {
                requester: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const reviewClubDeletionRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { approved } = req.body; // true or false
        const adminId = req.user.id;

        // Check if user is admin
        const admin = await prisma.user.findUnique({
            where: { id: adminId }
        });

        if (!admin || admin.role !== 'ADMIN') {
            return res.status(403).json({ error: "Only admins can review deletion requests" });
        }

        const deletionRequest = await prisma.clubDeletionRequest.findUnique({
            where: { id: parseInt(requestId) }
        });

        if (!deletionRequest) {
            return res.status(404).json({ error: "Deletion request not found" });
        }

        if (deletionRequest.status !== 'PENDING') {
            return res.status(400).json({ error: "This request has already been reviewed" });
        }

        // Update request status
        const updatedRequest = await prisma.clubDeletionRequest.update({
            where: { id: parseInt(requestId) },
            data: {
                status: approved ? 'APPROVED' : 'REJECTED',
                reviewedBy: adminId,
                reviewedAt: new Date()
            }
        });

        // If approved, delete the club and all related data
        if (approved) {
            // Delete in order to respect foreign key constraints
            await prisma.enrollmentRequest.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.payment.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.post.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.event.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.meeting.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.membership.deleteMany({
                where: { clubId: deletionRequest.clubId }
            });

            await prisma.club.delete({
                where: { id: deletionRequest.clubId }
            });
        }

        res.json({
            message: approved
                ? "Deletion request approved and club deleted successfully"
                : "Deletion request rejected",
            request: updatedRequest
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const updateClubDetails = async (req, res) => {
    try {
        const { clubId } = req.params;
        const { name, description, logoUrl } = req.body;
        const userId = req.user.id;

        const membership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId)
            }
        });

        if (!membership) {
            return res.status(403).json({ error: "You are not a member of this club" });
        }

        // Check if user has permission to update club
        const hasPermission = ['PRESIDENT', 'VICE_PRESIDENT'].includes(membership.role) || membership.canUpdateClub;

        if (!hasPermission) {
            return res.status(403).json({ error: "You don't have permission to update club details" });
        }

        const updatedClub = await prisma.club.update({
            where: { id: parseInt(clubId) },
            data: {
                ...(name && { name }),
                ...(description && { description }),
                ...(logoUrl && { logoUrl })
            }
        });

        res.json({
            message: "Club details updated successfully",
            club: updatedClub
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const updateMemberPermissions = async (req, res) => {
    try {
        const { clubId, memberId } = req.params;
        const { canUpdateClub, canManageEvents, canManagePosts, canReviewEnrollments } = req.body;
        const userId = req.user.id;

        // Check if requester has permission (only President and VP can manage permissions)
        const requesterMembership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId)
            }
        });

        if (!requesterMembership || !['PRESIDENT', 'VICE_PRESIDENT'].includes(requesterMembership.role)) {
            return res.status(403).json({ error: "Only President or Vice President can manage permissions" });
        }

        // Get the target member
        const targetMembership = await prisma.membership.findUnique({
            where: { id: parseInt(memberId) },
            include: { user: true }
        });

        if (!targetMembership || targetMembership.clubId !== parseInt(clubId)) {
            return res.status(404).json({ error: "Member not found in this club" });
        }

        // Prevent modifying President or VP permissions (they have all permissions by default)
        if (['PRESIDENT', 'VICE_PRESIDENT'].includes(targetMembership.role)) {
            return res.status(400).json({ error: "Cannot modify permissions for President or Vice President" });
        }

        const updatedMembership = await prisma.membership.update({
            where: { id: parseInt(memberId) },
            data: {
                ...(canUpdateClub !== undefined && { canUpdateClub }),
                ...(canManageEvents !== undefined && { canManageEvents }),
                ...(canManagePosts !== undefined && { canManagePosts }),
                ...(canReviewEnrollments !== undefined && { canReviewEnrollments })
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        res.json({
            message: "Member permissions updated successfully",
            membership: updatedMembership
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const getClubMembers = async (req, res) => {
    try {
        const { clubId } = req.params;
        const userId = req.user.id;

        // Check if user is a member of the club
        const membership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId)
            }
        });

        if (!membership) {
            return res.status(403).json({ error: "You are not a member of this club" });
        }

        const members = await prisma.membership.findMany({
            where: { clubId: parseInt(clubId) },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: [
                { role: 'asc' },
                { user: { name: 'asc' } }
            ]
        });

        res.json(members);
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const updateMemberRole = async (req, res) => {
    try {
        const { clubId, memberId } = req.params;
        const { role } = req.body;
        const userId = req.user.id;

        // Only President can change roles
        const requesterMembership = await prisma.membership.findFirst({
            where: {
                userId: userId,
                clubId: parseInt(clubId)
            }
        });

        if (!requesterMembership || requesterMembership.role !== 'PRESIDENT') {
            return res.status(403).json({ error: "Only the President can change member roles" });
        }

        // Validate role
        const validRoles = ['PRESIDENT', 'VICE_PRESIDENT', 'SECRETARY', 'TREASURER', 'MEMBER'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        const targetMembership = await prisma.membership.findUnique({
            where: { id: parseInt(memberId) }
        });

        if (!targetMembership || targetMembership.clubId !== parseInt(clubId)) {
            return res.status(404).json({ error: "Member not found in this club" });
        }

        // If promoting to President, demote current President to Vice President
        if (role === 'PRESIDENT') {
            await prisma.membership.update({
                where: { id: requesterMembership.id },
                data: { role: 'VICE_PRESIDENT' }
            });
        }

        const updatedMembership = await prisma.membership.update({
            where: { id: parseInt(memberId) },
            data: { role: role },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        res.json({
            message: `Member role updated to ${role}`,
            membership: updatedMembership
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}
