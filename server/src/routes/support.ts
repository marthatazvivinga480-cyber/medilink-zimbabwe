import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  SUPPORT_STATUSES,
  SUPPORT_TOPICS,
  SupportTicket,
} from "../models/SupportTicket.js";

/* ------------------------------------------------------------------ */
/* Public: submit a contact message                                    */
/* ------------------------------------------------------------------ */

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  topic: z.enum(SUPPORT_TOPICS),
  message: z.string().trim().min(10).max(4000),
  // Honeypot: real users never fill this hidden field. Bots often do.
  website: z.string().max(0).optional().default(""),
});

export const publicSupportRouter = Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many messages from this address. Please try again later." },
});

publicSupportRouter.post("/contact", contactLimiter, async (req, res, next) => {
  try {
    const parsed = contactMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      // Honeypot filled: pretend success so the bot learns nothing.
      if (req.body && typeof req.body === "object" && req.body.website) {
        return res.status(201).json({ message: "Thank you. We have received your message." });
      }
      return res.status(400).json({
        message: "Please check the form and try again.",
        errors: parsed.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { name, email, topic, message } = parsed.data;
    const ticket = await SupportTicket.create({ name, email, topic, message });

    return res.status(201).json({
      message: "Thank you. We have received your message and will reply soon.",
      reference: String(ticket._id).slice(-8).toUpperCase(),
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ */
/* Admin: list and update tickets                                       */
/* ------------------------------------------------------------------ */

export const adminSupportRouter = Router();
adminSupportRouter.use(requireAuth, requireRole("admin"));

const statusFilterSchema = z.enum(SUPPORT_STATUSES).optional();

adminSupportRouter.get("/", async (req, res, next) => {
  try {
    const status = statusFilterSchema.safeParse(req.query.status);
    const filter = status.success && status.data ? { status: status.data } : {};
    const tickets = await SupportTicket.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

const updateTicketSchema = z.object({
  status: z.enum(SUPPORT_STATUSES),
  adminNote: z.string().trim().max(2000).optional(),
});

adminSupportRouter.patch("/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id ?? "");
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return res.status(404).json({ message: "Ticket not found." });
    }
    const parsed = updateTicketSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Please choose a valid status." });
    }
    const update: Record<string, unknown> = { status: parsed.data.status };
    if (parsed.data.adminNote !== undefined) update.adminNote = parsed.data.adminNote;

    const ticket = await SupportTicket.findByIdAndUpdate(id, update, { new: true });
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found." });
    }
    return res.json({ ticket });
  } catch (err) {
    next(err);
  }
});
