# PreVue Backend

Backend API server for PreVue AI Interview Platform.

## Structure

```
backend/
├── src/
│   ├── routes/         # API route handlers
│   ├── controllers/    # Request controllers
│   ├── services/       # Business logic
│   ├── models/         # Data models
│   ├── middleware/     # Express middleware
│   ├── utils/          # Utility functions
│   └── index.ts        # Entry point
├── tests/              # Backend tests
├── package.json        # Backend dependencies
└── tsconfig.json       # TypeScript config
```

## Getting Started

This directory is reserved for backend API code. Currently, the application uses Supabase for backend services, but this directory can be used for:

- Custom API endpoints
- Server-side business logic
- Background jobs
- Webhook handlers
- Third-party integrations

## Future Setup

When ready to add backend code:

1. Initialize dependencies: `npm install`
2. Set up TypeScript configuration
3. Create API routes and handlers
4. Connect to Supabase or other services
