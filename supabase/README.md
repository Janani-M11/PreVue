# Supabase Configuration

Database schema, migrations, and Supabase configuration for PreVue.

## Structure

```
supabase/
├── config.toml         # Supabase local development config
└── migrations/          # Database migration files
    └── *.sql           # SQL migration files
```

## Local Development

To run Supabase locally:

```sh
# Start Supabase locally
supabase start

# Apply migrations
supabase db reset

# Generate TypeScript types
supabase gen types typescript --local > ../frontend/src/integrations/supabase/types.ts
```

## Migrations

Database migrations are stored in `migrations/` directory. Each migration file contains SQL statements to modify the database schema.

### Creating a Migration

```sh
supabase migration new migration_name
```

### Applying Migrations

```sh
supabase db reset  # Resets and applies all migrations
```

## Database Schema

The database includes:

- `user_roles` - User role assignments
- `profiles` - User profile information
- `questions` - Interview question bank
- `interview_sessions` - Interview session records
- `session_questions` - Questions linked to sessions
- `responses` - Candidate responses
- `recruiter_invitations` - Recruiter approval workflow

See migration files for detailed schema definitions.
