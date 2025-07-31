# SiteCrackr Deployment Guide

## GitHub OAuth App Setup

### 1. Create GitHub OAuth Application

1. Go to [GitHub Developer Settings](https://github.com/settings/applications/new)
2. Fill in the application details:
   - **Application name**: `SiteCrackr`
   - **Homepage URL**: `https://your-app.vercel.app` (or your domain)
   - **Authorization callback URL**: `https://your-app.vercel.app/api/auth/callback/github`

### 2. Environment Variables

Set these environment variables in your deployment platform:

#### Required for Production:
```env
# GitHub OAuth (from your GitHub App)
GITHUB_ID=your_github_client_id
GITHUB_SECRET=your_github_client_secret

# Authentication
SESSION_SECRET=your-super-secret-session-key-min-32-chars
NEXTAUTH_SECRET=your-super-secret-nextauth-key-min-32-chars
NEXTAUTH_URL=https://your-app.vercel.app

# Database (provided by your hosting service)
DATABASE_URL=postgresql://username:password@host:port/database

# OpenAI API
OPENAI_API_KEY=sk-your-openai-api-key

# Production
NODE_ENV=production
```

## Deployment Platforms

### Vercel Deployment

1. **Connect Repository**: Import your GitHub repository to Vercel
2. **Environment Variables**: Add all required environment variables in Vercel dashboard
3. **Build Settings**:
   - Framework Preset: `Other`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

4. **Database**: Use Vercel Postgres or external PostgreSQL service
5. **GitHub OAuth**: Update callback URL to your Vercel domain

### Railway Deployment

1. **Connect Repository**: Deploy from GitHub on Railway
2. **Environment Variables**: Add all required environment variables in Railway dashboard
3. **Database**: Use Railway PostgreSQL add-on
4. **GitHub OAuth**: Update callback URL to your Railway domain

### General Production Checklist

- [ ] GitHub OAuth App created with correct callback URLs
- [ ] All environment variables configured
- [ ] Database tables created (run `npm run db:push`)
- [ ] OpenAI API key configured
- [ ] NEXTAUTH_URL set to production domain
- [ ] SESSION_SECRET and NEXTAUTH_SECRET are secure (32+ characters)
- [ ] trustHost: true configured for Vercel compatibility

## Local Development

1. Copy `.env.example` to `.env`
2. Update environment variables with your values
3. Run `npm run db:push` to setup database
4. Run `npm run dev` to start development server

## Security Notes

- Never commit environment variables to version control
- Use strong, unique secrets for SESSION_SECRET and NEXTAUTH_SECRET
- Keep your GitHub OAuth credentials secure
- Use HTTPS in production (enforced by hosting platforms)

## Troubleshooting

### Authentication Issues
- Verify GitHub OAuth callback URLs match exactly
- Check that all authentication environment variables are set
- Ensure NEXTAUTH_URL matches your domain exactly

### Database Issues
- Verify DATABASE_URL format and credentials
- Run database migrations: `npm run db:push`
- Check database connection and permissions

### Build Issues
- Ensure all dependencies are listed in package.json
- Check that build command matches your setup
- Verify environment variables are available during build