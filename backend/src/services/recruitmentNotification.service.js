import { createNotification } from "./notification.service.js";

const statusNotifications = Object.freeze({
  REVIEWING: {
    type: "APPLICATION_REVIEWING",
    title: "Application under review",
    body: (jobTitle) =>
      `Your application for ${jobTitle} is now under review.`,
  },

  SHORTLISTED: {
    type: "APPLICATION_SHORTLISTED",
    title: "You've been shortlisted!",
    body: (jobTitle) =>
      `Congratulations! You've been shortlisted for ${jobTitle}.`,
  },

  INTERVIEW: {
    type: "INTERVIEW_INVITATION",
    title: "Interview stage",
    body: (jobTitle) =>
      `Your application for ${jobTitle} has moved to the interview stage.`,
  },

  HIRED: {
    type: "APPLICATION_HIRED",
    title: "Congratulations! You've been hired",
    body: (jobTitle) =>
      `Your application for ${jobTitle} has been marked as hired.`,
  },

  REJECTED: {
    type: "APPLICATION_REJECTED",
    title: "Application update",
    body: (jobTitle) =>
      `Your application for ${jobTitle} was not selected. Keep exploring new opportunities on DevHire.`,
  },
});

export const notifyApplicationReceived = async (
  tx,
  {
    employerUserId,
    applicationId,
    jobTitle,
  },
) => {
  return createNotification(tx, {
    recipientId: employerUserId,
    applicationId,
    type: "APPLICATION_RECEIVED",
    title: "New application received",
    body: `A developer has applied for your ${jobTitle} vacancy.`,
  });
};

export const notifyApplicationStatusChanged = async (
  tx,
  {
    developerUserId,
    applicationId,
    jobTitle,
    status,
  },
) => {
  if (!Object.hasOwn(statusNotifications, status)) {
    throw new Error(
      `Unsupported recruitment notification status: ${status}`,
    );
  }

  const notification = statusNotifications[status];

  return createNotification(tx, {
    recipientId: developerUserId,
    applicationId,
    type: notification.type,
    title: notification.title,
    body: notification.body(jobTitle),
  });
};

export const notifyApplicationWithdrawn = async (
  tx,
  {
    employerUserId,
    applicationId,
    jobTitle,
  },
) => {
  return createNotification(tx, {
    recipientId: employerUserId,
    applicationId,
    type: "APPLICATION_WITHDRAWN",
    title: "Application withdrawn",
    body: `A developer has withdrawn their application for ${jobTitle}.`,
  });
};
