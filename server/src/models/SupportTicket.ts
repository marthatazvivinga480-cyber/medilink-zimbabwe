import { Schema, model, type Document } from "mongoose";

export const SUPPORT_TOPICS = [
  "Healthcare provider onboarding",
  "Hospital partnership",
  "Technical support",
  "Other",
] as const;

export const SUPPORT_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

export type SupportTopic = (typeof SUPPORT_TOPICS)[number];
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface SupportTicketDocument extends Document {
  name: string;
  email: string;
  topic: SupportTopic;
  message: string;
  status: SupportStatus;
  adminNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<SupportTicketDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    topic: { type: String, enum: SUPPORT_TOPICS, required: true },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: SUPPORT_STATUSES, default: "open", required: true, index: true },
    adminNote: { type: String, default: "", maxlength: 2000 },
  },
  { timestamps: true },
);

export const SupportTicket = model<SupportTicketDocument>("SupportTicket", supportTicketSchema);
