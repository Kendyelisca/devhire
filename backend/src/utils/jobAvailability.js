export function availableJobFilter(now = new Date()) {
  return {
    status: "PUBLISHED",
    moderationStatus: "ALLOWED",

    OR: [
      { expiresAt: null },
      { expiresAt: { gt: now } },
    ],

    employer: {
      is: {
        user: {
          is: {
            role: "EMPLOYER",
            isActive: true,
          },
        },
      },
    },
  };
}
