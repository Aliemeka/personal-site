/**
 * Resume content, rendered by the Resume window (/resume) and the printable
 * version (/resume/print) that public/resume.pdf is generated from.
 *
 * Based on the Notion resume, updated with Spit.sh, the Rust projects and
 * open-source work on ethlambda. After editing, regenerate the PDF:
 *   node scripts/build-resume-pdf.mjs   (see the script for setup)
 */

export type ResumeLink = { label: string; href: string };

export type ResumeEntry = {
  title: string;
  org: string;
  meta: string; // location and dates, as written on the resume
  link?: ResumeLink;
  summary?: string;
  points: string[];
};

export type ResumeProject = {
  name: string;
  link?: ResumeLink;
  stack: string;
  points: string[];
};

export const resume = {
  name: "Chukwuemeka Allison",
  headline: "Senior Product Engineer | FastAPI • React • Next.js • Postgres • Redis • Rust",
  location: "Enugu, Nigeria · Remote",
  summary:
    "Product-focused fullstack engineer and startup founder with 6+ years building and shipping production software across fintech, developer tools, and edtech. I specialise in owning products end-to-end with a strong focus on user experience, performance, and fast iteration. Lately I've been building systems software in Rust and contributing to open-source Ethereum infrastructure.",

  contact: [
    { label: "emekaallison4@gmail.com", href: "mailto:emekaallison4@gmail.com" },
    { label: "emekaallison.com", href: "https://emekaallison.com" },
    { label: "github.com/Aliemeka", href: "https://github.com/Aliemeka" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/chukwuemeka-allison" },
  ] satisfies ResumeLink[],

  experience: [
    {
      title: "Founder and Lead Engineer",
      org: "Dome Academy",
      meta: "Remote · Jun 2023 – Present",
      link: { label: "thedomeacademy.com", href: "https://thedomeacademy.com" },
      summary:
        "Founded and built a full-stack developer education platform from scratch, designing the entire product architecture, developer infrastructure, and user experience.",
      points: [
        "Architected and built a full-stack learning platform using Next.js, TypeScript, FastAPI, PostgreSQL, and Redis, supporting authentication, course delivery, student portfolios, and live learning sessions.",
        "Optimised platform performance through code splitting, caching strategies, and query optimisation, reducing page load times by ~50%.",
        "Built background job processing system using Celery and Redis for handling async operations like email notifications, data processing, and scheduled tasks.",
        "Designed PostgreSQL database schema with optimised indexing strategies, reducing query times by 40% for high-traffic endpoints.",
        "Implemented event-driven webhook systems for subscription billing and payment workflows, enabling automated user provisioning and real-time access control.",
        "Led cohort-based training programs teaching 100+ developers modern software engineering practices.",
        "Migrated infrastructure from managed hosting to self-hosted Docker infrastructure, reducing hosting costs by 60% while maintaining reliability.",
        "Built internal analytics tooling to track student engagement and platform metrics for product iteration.",
      ],
    },
    {
      title: "Fullstack Software Engineer",
      org: "Onboard Exchange, Nestcoin",
      meta: "British Virgin Islands (Remote) · Nov 2021 – Jan 2026",
      summary:
        "Worked on financial infrastructure products democratizing access to global finance, payments and transactions through blockchain across multiple markets. Contributed to multiple core products including Exchange, Bridge Pay, Direct Accounts, and Affiliate Dashboard.",
      points: [
        "Built RESTful API integrations connecting frontend React applications to backend microservices for crypto P2P trading platform serving Nigeria and Sub-Saharan markets.",
        "Designed and implemented React frontends for financial transaction systems handling real-time data updates and high-frequency events.",
        "Built shared infrastructure using Turborepo monorepo architecture, allowing multiple teams to share APIs, UI components, and type-safe client libraries.",
        "Developed a type-safe API client layer used across multiple products, improving reliability and reducing integration bugs.",
        "Implemented real-time transaction state systems using WebSockets and event-driven UI patterns.",
        "Built a design system with Storybook and atomic component architecture, accelerating feature development across teams.",
        "Improved performance through bundle optimization, code splitting, and caching strategies.",
      ],
    },
    {
      title: "Fullstack Engineer",
      org: "Tenece",
      meta: "Enugu, Nigeria · Aug 2020 – Dec 2021",
      points: [
        "Led 5-person development team to deliver case management software in 5 weeks using test-driven development, achieving 85% code coverage.",
        "Applied SOLID principles and dependency injection in .NET Core applications, creating maintainable and extensible codebases.",
      ],
    },
    {
      title: "Front-end Developer",
      org: "Blinqpay",
      meta: "Lagos, Nigeria (Remote) · Mar 2020 – Aug 2020",
      points: [
        "Designed and implemented a fully functional financial merchant dashboard with React.js and integrated API interactions with the backend in 3 months.",
        "Collaborated cross-functionally using Asana for project coordination and API contract discussions.",
      ],
    },
  ] satisfies ResumeEntry[],

  openSource: [
    {
      title: "Contributor",
      org: "ethlambda by LambdaClass",
      meta: "Rust · May 2026 – Present",
      link: {
        label: "Merged pull requests",
        href: "https://github.com/lambdaclass/ethlambda/pulls?q=is%3Apr+state%3Aclosed+author%3AAliemeka",
      },
      summary:
        "Contributing to ethlambda, a minimalist and fast Ethereum consensus client written in Rust, with support for both the Beacon Chain and the Lean Chain.",
      points: [
        "Added support for multiple checkpoint-sync URLs, failing over to the next peer when one errors (#374).",
        "Replaced an assertion in the fork-choice store with typed error handling, so callers get a descriptive error instead of a panic (#362).",
        "Wrote the reference documentation for the client's data storage layout (#515).",
        "Refactored fork-choice attestation handling to move tree logging to the call site (#536).",
      ],
    },
  ] satisfies ResumeEntry[],

  skills: [
    { group: "Languages", items: "Python • TypeScript • JavaScript • Rust • C#" },
    { group: "Frontend", items: "React • Next.js • Tailwind CSS • Zustand • Vite • Shadcn-UI" },
    { group: "Backend", items: "FastAPI • Node.js • Django • .NET • Tokio" },
    { group: "Infrastructure", items: "PostgreSQL • Redis • Docker • AWS • CI/CD" },
    {
      group: "Architecture",
      items: "API Design • Monorepos • Event-driven systems • Background jobs • Distributed systems fundamentals",
    },
  ],

  projects: [
    {
      name: "Spit.sh (URL Shortener Service)",
      link: { label: "spit.sh", href: "https://spit.sh" },
      stack: "Next.js, FastAPI, PostgreSQL, Better Auth",
      points: [
        "Built a high-performance, open-source URL shortening service with projects, tags and UTM parameters.",
        "Recorded click analytics (location, device, browser, referrer, campaign) in background tasks, so tracking never adds latency to redirects.",
        "Optimized database queries and indexing achieving sub-50ms response times, with composite indexes behind a per-project analytics API.",
        "Added Free and Pro plans with usage quotas, rate limiting and webhook-driven billing.",
      ],
    },
    {
      name: "rex-evm",
      link: { label: "github.com/Aliemeka/rex-evm", href: "https://github.com/Aliemeka/rex-evm" },
      stack: "Rust",
      points: [
        "Built a minimal Ethereum Virtual Machine in Rust with a CLI that executes raw bytecode and traces every opcode.",
        "Modelled call frames for CALL, DELEGATECALL, STATICCALL, CREATE and CREATE2, with state snapshots so reverted sub-calls roll back cleanly.",
      ],
    },
    {
      name: "rs-miniredis",
      link: { label: "crates.io/crates/rs-miniredis", href: "https://crates.io/crates/rs-miniredis" },
      stack: "Rust, Tokio",
      points: [
        "Published an in-memory key-value store to crates.io, usable as a CLI server or an embeddable library.",
        "Built an async TCP server with a task per connection, a shared RwLock-guarded store, and lazy plus active key expiry.",
      ],
    },
    {
      name: "Dome Academy Platform",
      link: { label: "thedomeacademy.com", href: "https://thedomeacademy.com" },
      stack: "FastAPI, PostgreSQL, Redis, Celery, Docker, Next.js",
      points: [
        "Production learning platform handling user authentication, course delivery, portfolio management, and real-time webinars.",
        "Implemented async task processing for background jobs (email notifications, data exports, report generation).",
        "Built internal APIs consumed by frontend applications and third-party services.",
      ],
    },
  ] satisfies ResumeProject[],

  education: [
    {
      title: "Bachelor's Degree in Industrial Physics",
      org: "Covenant University",
      meta: "Ota · 2013 – 2017",
      points: [
        "Best graduating student in Electronics and I.T. Applications.",
        "Final Year Project: Developed IoT pulse oximeter with cloud networking integration for remote patient monitoring.",
      ],
    },
  ] satisfies ResumeEntry[],
};
