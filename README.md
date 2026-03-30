# PreVue - AI Interview Platform

AI-powered interview simulation platform for candidates and recruiters.

## 📁 Project Structure

```
prevue-ai-interviews/
├── frontend/          # React + TypeScript frontend application
│   ├── src/          # Source code (components, pages, hooks, etc.)
│   ├── public/       # Static assets
│   ├── index.html    # HTML entry point
│   └── package.json  # Frontend dependencies
│
├── backend/          # Backend API server (future)
│   ├── src/          # Backend source code
│   └── package.json  # Backend dependencies
│
├── supabase/         # Database and Supabase configuration
│   ├── config.toml   # Supabase local config
│   └── migrations/   # Database migration files
│
└── .env              # Environment variables
```

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Supabase account (or local Supabase)

### Quick Start

1. **Install dependencies:**
   ```sh
   cd frontend
   npm install
   ```

2. **Set up environment variables:**
   ```sh
   # Copy .env.example to .env and fill in your Supabase credentials
   cp .env.example .env
   ```

3. **Start development server:**
   ```sh
   cd frontend
   npm run dev
   ```

   The app will be available at `http://localhost:8080`

### From Root Directory

You can also run commands from the root:

```sh
npm run dev          # Start frontend dev server
npm run build        # Build frontend for production
npm run test         # Run frontend tests
npm run install:all  # Install frontend dependencies
```

## 🛠️ Development

### Frontend Development

```sh
cd frontend
npm run dev      # Start dev server
npm run build    # Build for production
npm run lint     # Run linter
npm test         # Run tests
npm run preview  # Preview production build
```

### Database Migrations

```sh
cd supabase
supabase start           # Start local Supabase
supabase db reset        # Reset and apply migrations
supabase migration new   # Create new migration
```

### Generate TypeScript Types

```sh
cd supabase
supabase gen types typescript --local > ../frontend/src/integrations/supabase/types.ts
```

## 📦 Technologies

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Database**: PostgreSQL via Supabase
- **State Management**: React Query (TanStack Query)
- **Routing**: React Router v6

## 📂 Directory Structure Details

### Frontend (`/frontend`)

```
frontend/
├── src/
│   ├── components/      # Reusable React components
│   │   ├── admin/      # Admin-specific components
│   │   ├── dashboard/   # Dashboard components
│   │   ├── landing/    # Landing page sections
│   │   ├── layout/     # Layout components (Header, Footer)
│   │   └── ui/         # shadcn/ui components
│   ├── pages/          # Page components
│   │   ├── dashboard/  # Dashboard pages
│   │   └── interview/  # Interview pages
│   ├── hooks/          # Custom React hooks
│   ├── lib/            # Utility functions
│   ├── integrations/   # Third-party integrations
│   │   └── supabase/   # Supabase client and types
│   └── assets/         # Images, fonts, etc.
├── public/             # Static files served as-is
└── index.html          # HTML entry point
```


### Backend (`/backend`)

Reserved for future backend API code:
- Custom API endpoints
- Server-side business logic
- Background jobs
- Webhook handlers

### Supabase (`/supabase`)

- `config.toml` - Local Supabase configuration
- `migrations/` - SQL migration files for database schema

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Frontend Configuration

All frontend config files are in `/frontend`:
- `vite.config.ts` - Vite bundler configuration
- `tsconfig.json` - TypeScript configuration
- `tailwind.config.ts` - Tailwind CSS configuration
- `eslint.config.js` - ESLint configuration

## 🧪 Testing

```sh
cd frontend
npm test           # Run tests once
npm run test:watch # Run tests in watch mode
```

## 📝 Scripts

### Root Level Scripts

- `npm run dev` - Start frontend development server
- `npm run build` - Build frontend for production
- `npm run test` - Run frontend tests
- `npm run install:all` - Install frontend dependencies
- `npm run supabase:start` - Start local Supabase
- `npm run supabase:stop` - Stop local Supabase
- `npm run supabase:reset` - Reset Supabase database

### Frontend Scripts

See `frontend/package.json` for all available scripts.

## 🚢 Deployment

### Frontend Deployment

```sh
cd frontend
npm run build
# Deploy the dist/ folder to your hosting platform
```

### Database Deployment

```sh
cd supabase
supabase db push  # Push migrations to production
```

## 📚 Documentation

- [Frontend README](./frontend/README.md) - Frontend-specific documentation
- [Backend README](./backend/README.md) - Backend structure and guidelines
- [Supabase README](./supabase/README.md) - Database and Supabase setup

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

Private project - All rights reserved
