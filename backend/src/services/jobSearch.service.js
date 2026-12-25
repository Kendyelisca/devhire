import { prisma } from "../config/prisma.js";
import { z } from "zod";

const optionalText = (max) =>
  z.string().trim().max(max).optional();

const salaryValue = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/)
  .transform(Number)
  .optional();

export const jobSearchSchema = z.object({
  q: optionalText(150),
  location: optionalText(150),

  workplaceType: z.enum([
    "REMOTE",
    "HYBRID",
    "ONSITE",
  ]).optional(),

  employmentType: z.enum([
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
    "FREELANCE",
    "INTERNSHIP",
  ]).optional(),

  experienceLevel: z.enum([
    "ENTRY",
    "JUNIOR",
    "MID",
    "SENIOR",
    "LEAD",
  ]).optional(),

  currency: z.string()
    .regex(/^[A-Z]{3}$/)
    .optional(),

  minSalary: salaryValue,
  maxSalary: salaryValue,

  sort: z.enum([
    "newest",
    "oldest",
    "salary_high",
    "salary_low",
  ]).default("newest"),

  page: z.string()
    .regex(/^[1-9]\d{0,3}$/)
    .transform(Number)
    .default(1),

  limit: z.string()
    .regex(/^[1-9]\d?$/)
    .transform(Number)
    .refine(value => value <= 50, {
      message: "Maximum page size is 50.",
    })
    .default(12),
})
.strict()
.superRefine((data, ctx) => {
  if (
    data.minSalary !== undefined &&
    data.maxSalary !== undefined &&
    data.minSalary > data.maxSalary
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["maxSalary"],
      message: "Maximum salary must be at least the minimum salary.",
    });
  }

  const usesSalary =
    data.minSalary !== undefined ||
    data.maxSalary !== undefined ||
    data.sort.startsWith("salary_");

  if (usesSalary && !data.currency) {
    ctx.addIssue({
      code: "custom",
      path: ["currency"],
      message: "Select a currency when filtering or sorting by salary.",
    });
  }
});

function contains(value) {
  return {
    contains: value.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive",
  };
}

export async function searchPublishedJobs(filters) {
  const {
    q,
    location,
    workplaceType,
    employmentType,
    experienceLevel,
    currency,
    minSalary,
    maxSalary,
    sort,
    page,
    limit,
  } = filters;

  const now = new Date();

  const conditions = [
    {
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
  ];

  if (q) {
    const terms = [
      ...new Set(
        q.toLowerCase().split(/\s+/).filter(Boolean)
      ),
    ];

    for (const term of terms) {
      const matches = [
        { title: contains(term) },
        { description: contains(term) },
        { requirements: contains(term) },
        { location: contains(term) },
        {
          employer: {
            companyName: contains(term),
          },
        },
        {
          tags: {
            hasSome: [
              term,
              term.toUpperCase(),
              term.charAt(0).toUpperCase() + term.slice(1),
            ],
          },
        },
      ];

      const workplaceTerms = {
        remote: "REMOTE",
        hybrid: "HYBRID",
        onsite: "ONSITE",
      };

      if (Object.hasOwn(workplaceTerms, term)) {
        matches.push({
          workplaceType: workplaceTerms[term],
        });
      }

      conditions.push({ OR: matches });
    }
  }

  if (location) {
    conditions.push({
      location: contains(location),
    });
  }

  if (workplaceType) {
    conditions.push({ workplaceType });
  }

  if (employmentType) {
    conditions.push({ employmentType });
  }

  if (experienceLevel) {
    conditions.push({ experienceLevel });
  }

  if (currency) {
    conditions.push({ currency });
  }

  if (minSalary !== undefined) {
    conditions.push({
      OR: [
        { salaryMax: { gte: minSalary } },
        {
          salaryMax: null,
          salaryMin: { gte: minSalary },
        },
      ],
    });
  }

  if (maxSalary !== undefined) {
    conditions.push({
      OR: [
        { salaryMin: { lte: maxSalary } },
        {
          salaryMin: null,
          salaryMax: { lte: maxSalary },
        },
      ],
    });
  }

  const where = {
    status: "PUBLISHED",
    AND: conditions,
  };

  const sorting = {
    newest: [
      { publishedAt: "desc" },
      { id: "desc" },
    ],

    oldest: [
      { publishedAt: "asc" },
      { id: "asc" },
    ],

    salary_high: [
      { salaryMax: { sort: "desc", nulls: "last" } },
      { publishedAt: "desc" },
      { id: "desc" },
    ],

    salary_low: [
      { salaryMin: { sort: "asc", nulls: "last" } },
      { publishedAt: "desc" },
      { id: "desc" },
    ],
  };

  const [jobs, total] = await prisma.$transaction([
    prisma.job.findMany({
      where,
      include: {
        employer: {
          select: {
            id: true,
            companyName: true,
            description: true,
            website: true,
            logoUrl: true,
            location: true,
          },
        },
      },
      orderBy: sorting[sort],
      skip: (page - 1) * limit,
      take: limit,
    }),

    prisma.job.count({ where }),
  ], {
    isolationLevel: "RepeatableRead",
  });

  const totalPages = Math.ceil(total / limit);

  return {
    jobs,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
