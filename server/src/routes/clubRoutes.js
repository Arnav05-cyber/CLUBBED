import express from 'express';
import {
    getAllClubs,
    viewClub,
    requestClubCreation,
    approveClubRequest,
    getPendingClubRequests,
    requestClubDeletion,
    getPendingDeletionRequests,
    reviewClubDeletionRequest,
    toggleEnrollment,
    submitEnrollmentRequest,
    getPendingEnrollments,
    reviewEnrollmentRequest,
    updateClubDetails,
    updateMemberPermissions,
    getClubMembers,
    updateMemberRole
} from '../controllers/clubController.js';
import { 
    authenticate, 
    isAdmin, 
    isClubMember, 
    hasClubPermission,
    isClubLeadership 
} from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/clubs', getAllClubs);
router.get('/clubs/:id', viewClub);

// Club creation & deletion (requires authentication)
router.post('/clubs/request', authenticate, requestClubCreation);
router.delete('/clubs/:clubId/request-deletion', authenticate, requestClubDeletion);

// Admin routes
router.get('/admin/club-requests', authenticate, isAdmin, getPendingClubRequests);
router.post('/admin/club-requests/:requestId/review', authenticate, isAdmin, approveClubRequest);
router.get('/admin/deletion-requests', authenticate, isAdmin, getPendingDeletionRequests);
router.post('/admin/deletion-requests/:requestId/review', authenticate, isAdmin, reviewClubDeletionRequest);

// Club management (requires membership)
router.patch('/clubs/:clubId/details', authenticate, isClubMember, hasClubPermission('canUpdateClub'), updateClubDetails);
router.get('/clubs/:clubId/members', authenticate, isClubMember, getClubMembers);

// Leadership only routes
router.patch('/clubs/:clubId/enrollment', authenticate, isClubMember, isClubLeadership, toggleEnrollment);
router.patch('/clubs/:clubId/members/:memberId/permissions', authenticate, isClubMember, isClubLeadership, updateMemberPermissions);
router.patch('/clubs/:clubId/members/:memberId/role', authenticate, isClubMember, updateMemberRole);

// Enrollment routes
router.post('/clubs/:clubId/enroll', authenticate, submitEnrollmentRequest);
router.get('/clubs/:clubId/enrollments', authenticate, isClubMember, isClubLeadership, getPendingEnrollments);
router.post('/enrollments/:requestId/review', authenticate, reviewEnrollmentRequest);

export default router;
