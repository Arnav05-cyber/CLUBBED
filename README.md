# CLUBBED - College Club Management Platform

A comprehensive platform for managing college clubs, events, memberships, and subscriptions.

## Features

### User Management
- College ID-based authentication
- Student and Admin roles
- Profile management
- Account activation/deactivation

### Club Management
- Club creation with admin approval
- Monthly subscription system ($29.99/month)
- Club deletion with admin approval
- Club details update by leadership
- Member role management (President, VP, Secretary, Treasurer, Member)
- Custom permission system for delegating tasks

### Enrollment System
- Open/close enrollment for clubs
- Custom enrollment forms (JSON-based)
- Leadership approval for new members
- Automatic membership creation on approval

### Payment System
- Monthly subscription tracking
- Payment history
- Subscription status monitoring
- Automatic expiration handling

### Membership Features
- Role-based permissions
- Custom permission delegation
- Member management by leadership
- Activity tracking

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with bcrypt
- **API**: RESTful API

## Setup

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Arnav05-cyber/CLUBBED.git
cd CLUBBED
```

2. Install dependencies:
```bash
cd server
npm install
```

3. Set up environment variables:
Create a `.env` file in the `server` directory:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/clubber?schema=public"
JWT_SECRET="your-super-secret-jwt-key"
PORT=5000
```

4. Run Prisma migrations:
```bash
npx prisma migrate dev --name init
```

5. Generate Prisma Client:
```bash
npx prisma generate
```

6. Start the server:
```bash
npm run dev
```

## API Endpoints

### Authentication & Users
- `POST /api/users/signup` - Register with college ID
- `POST /api/users/signin` - Login with college ID
- `GET /api/users/:userId/profile` - Get user profile
- `PATCH /api/users/:userId/update` - Update profile
- `PATCH /api/users/:userId/change-password` - Change password
- `DELETE /api/users/:userId` - Delete account

### Admin - User Management
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:userId` - Update user (admin)

### Clubs
- `GET /api/clubs` - Get all clubs
- `GET /api/clubs/:id` - Get club details
- `POST /api/clubs/request` - Request club creation
- `DELETE /api/clubs/:clubId/request-deletion` - Request club deletion
- `PATCH /api/clubs/:clubId/details` - Update club details
- `GET /api/clubs/:clubId/members` - Get club members

### Admin - Club Management
- `GET /api/admin/club-requests` - Get pending club requests
- `POST /api/admin/club-requests/:requestId/review` - Approve/reject club
- `GET /api/admin/deletion-requests` - Get deletion requests
- `POST /api/admin/deletion-requests/:requestId/review` - Approve/reject deletion

### Enrollment
- `PATCH /api/clubs/:clubId/enrollment` - Toggle enrollment (leadership)
- `POST /api/clubs/:clubId/enroll` - Submit enrollment request
- `GET /api/clubs/:clubId/enrollments` - Get pending enrollments
- `POST /api/enrollments/:requestId/review` - Approve/reject enrollment

### Membership Management
- `PATCH /api/clubs/:clubId/members/:memberId/permissions` - Update permissions
- `PATCH /api/clubs/:clubId/members/:memberId/role` - Update member role

### Payments
- `POST /api/payments/initiate` - Initiate monthly payment
- `POST /api/payments/:paymentId/complete` - Complete payment
- `GET /api/clubs/:clubId/payments` - Get payment history
- `GET /api/clubs/:clubId/subscription-status` - Check subscription status

## Database Schema

### Models
- **User**: Students and admins with college ID authentication
- **Club**: Club information with subscription tracking
- **Membership**: User-club relationships with roles and permissions
- **ClubRequest**: Pending club creation requests
- **ClubDeletionRequest**: Pending club deletion requests
- **EnrollmentRequest**: Student enrollment applications
- **Payment**: Monthly subscription payments
- **Event**: Club events with media
- **Meeting**: Club meetings
- **Post**: Club posts and announcements

## Permission System

### Roles
- **PRESIDENT**: Full control, can change roles
- **VICE_PRESIDENT**: Full control except role changes
- **SECRETARY**: Leadership permissions
- **TREASURER**: Leadership permissions
- **MEMBER**: Basic member access

### Custom Permissions
- `canUpdateClub`: Edit club details
- `canManageEvents`: Create/edit events
- `canManagePosts`: Manage posts
- `canReviewEnrollments`: Approve/reject enrollments

## License

MIT

## Author

Arnav
