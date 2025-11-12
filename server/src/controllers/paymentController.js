import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const MONTHLY_SUBSCRIPTION_FEE = 29.99; // Set your subscription price

export const initiatePayment = async (req, res) => {
    try {
        const { clubId } = req.body;
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: clubId }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if user is the club creator
        if (club.createdBy !== userId) {
            return res.status(403).json({ error: "Only club creator can make payments" });
        }

        // Calculate subscription month (current month)
        const subscriptionMonth = new Date();
        subscriptionMonth.setDate(1); // First day of current month

        // Check if payment already exists for this month
        const existingPayment = await prisma.payment.findFirst({
            where: {
                clubId: clubId,
                subscriptionMonth: subscriptionMonth,
                status: { in: ['COMPLETED', 'PENDING'] }
            }
        });

        if (existingPayment) {
            return res.status(400).json({ error: "Payment already exists for this month" });
        }

        const payment = await prisma.payment.create({
            data: {
                amount: MONTHLY_SUBSCRIPTION_FEE,
                clubId: clubId,
                subscriptionMonth: subscriptionMonth
            }
        });

        res.status(201).json({
            message: "Payment initiated",
            payment: payment,
            // In production, return payment gateway URL/token here
            paymentUrl: `/payment/${payment.id}/checkout`
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const completePayment = async (req, res) => {
    try {
        const { paymentId } = req.params;
        const { transactionId, paymentMethod } = req.body;

        const payment = await prisma.payment.findUnique({
            where: { id: parseInt(paymentId) },
            include: { club: true }
        });

        if (!payment) {
            return res.status(404).json({ error: "Payment not found" });
        }

        if (payment.status === 'COMPLETED') {
            return res.status(400).json({ error: "Payment already completed" });
        }

        // Update payment status
        const updatedPayment = await prisma.payment.update({
            where: { id: parseInt(paymentId) },
            data: {
                status: 'COMPLETED',
                transactionId: transactionId,
                paymentMethod: paymentMethod,
                paidAt: new Date()
            }
        });

        // Update club subscription
        const now = new Date();
        const subscriptionEnd = new Date(now);
        subscriptionEnd.setMonth(subscriptionEnd.getMonth() + 1);

        await prisma.club.update({
            where: { id: payment.clubId },
            data: {
                subscriptionStatus: 'ACTIVE',
                subscriptionStartDate: payment.club.subscriptionStartDate || now,
                subscriptionEndDate: subscriptionEnd
            }
        });

        res.json({
            message: "Payment completed successfully",
            payment: updatedPayment
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const getClubPaymentHistory = async (req, res) => {
    try {
        const { clubId } = req.params;
        const userId = req.user.id;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if user is club creator or admin
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (club.createdBy !== userId && user.role !== 'ADMIN') {
            return res.status(403).json({ error: "Unauthorized" });
        }

        const payments = await prisma.payment.findMany({
            where: { clubId: parseInt(clubId) },
            orderBy: { createdAt: 'desc' }
        });

        res.json({
            club: {
                id: club.id,
                name: club.name,
                subscriptionStatus: club.subscriptionStatus,
                subscriptionEndDate: club.subscriptionEndDate
            },
            payments: payments
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}

export const checkSubscriptionStatus = async (req, res) => {
    try {
        const { clubId } = req.params;

        const club = await prisma.club.findUnique({
            where: { id: parseInt(clubId) }
        });

        if (!club) {
            return res.status(404).json({ error: "Club not found" });
        }

        // Check if subscription is expired
        const now = new Date();
        if (club.subscriptionEndDate && club.subscriptionEndDate < now) {
            await prisma.club.update({
                where: { id: parseInt(clubId) },
                data: { subscriptionStatus: 'EXPIRED' }
            });

            return res.json({
                status: 'EXPIRED',
                message: "Subscription has expired. Please renew to continue.",
                subscriptionEndDate: club.subscriptionEndDate
            });
        }

        res.json({
            status: club.subscriptionStatus,
            subscriptionEndDate: club.subscriptionEndDate,
            isActive: club.subscriptionStatus === 'ACTIVE'
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
}
