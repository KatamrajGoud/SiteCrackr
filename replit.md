# SiteCrackr - Website Quality Assurance Tool

## Overview

SiteCrackr is a comprehensive website quality assurance Micro SaaS application that provides automated testing, AI-powered analysis, and detailed reporting for website issues. The platform allows users to input website URLs, run comprehensive tests including broken link detection, performance analysis, and accessibility audits, and receive actionable insights powered by AI.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/UI components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: Express sessions with PostgreSQL store
- **Authentication**: Replit OpenID Connect (OIDC) integration

### Database Schema
- **Users**: Stores user profiles with OAuth data
- **Website Tests**: Records test configurations and results
- **Test Issues**: Individual issues found during testing
- **Bug Reports**: User-generated reports with detailed descriptions
- **Sessions**: Express session storage for authentication state

## Key Components

### Authentication System
- **Strategy**: GitHub OAuth with passport-github2 strategy (migrated from Replit OIDC)
- **Session Management**: PostgreSQL-backed sessions with configurable TTL
- **Security**: HTTP-only cookies with secure flags in production
- **Production Ready**: Environment variables for GITHUB_ID, GITHUB_SECRET, NEXTAUTH_URL

### Website Analysis Engine
- **Test Types**: Basic, comprehensive, and accessibility-focused testing
- **Async Processing**: Non-blocking test execution with status tracking
- **Issue Detection**: Broken links, performance metrics, accessibility violations
- **AI Integration**: OpenAI GPT-4o for intelligent analysis and recommendations

### User Interface
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Component System**: Reusable Shadcn/UI components
- **Real-time Updates**: Query polling for test progress tracking
- **Data Visualization**: Progress indicators and result summaries

### Bug Reporting System
- **Issue Tracking**: Convert test findings into detailed bug reports
- **Categorization**: Severity levels and issue categories
- **User Notes**: Custom descriptions and priority settings

## Data Flow

1. **User Authentication**: GitHub OAuth flow → Session creation → Database user record
2. **Test Initiation**: URL input → Test configuration → Database test record
3. **Analysis Pipeline**: Async website analysis → Issue detection → AI enhancement
4. **Result Storage**: Test results → Individual issues → Database persistence
5. **User Feedback**: Issue review → Bug report creation → Export capabilities

## External Dependencies

### Core Services
- **Neon Database**: PostgreSQL hosting with connection pooling
- **OpenAI API**: GPT-4o for AI-powered analysis and suggestions
- **GitHub OAuth**: Authentication provider for production deployment

### Development Tools
- **Vite**: Fast development server and build tool
- **Drizzle Kit**: Database migrations and schema management
- **ESBuild**: Production build optimization

### Third-party Libraries
- **Analysis Tools**: Cheerio for HTML parsing, broken-link-checker for URL validation
- **UI Components**: Comprehensive Radix UI primitives for accessibility
- **Form Validation**: Zod schemas for type-safe data validation

## Deployment Strategy

### Development Environment
- **Platform**: Replit for collaborative development
- **Hot Reload**: Vite development server with HMR
- **Database**: Neon serverless PostgreSQL
- **Environment Variables**: Secure handling of API keys and database URLs

### Production Deployment
- **Target Platforms**: Railway, Vercel, or Render (zero-cost compatible)
- **Build Process**: Vite frontend build + ESBuild backend bundling
- **Static Assets**: Served from dist/public directory
- **Database Migrations**: Drizzle migrations with PostgreSQL dialect

### Scalability Considerations
- **Serverless Functions**: Ready for migration to serverless architecture
- **Connection Pooling**: Neon serverless with WebSocket support
- **Async Processing**: Non-blocking test execution for concurrent users
- **Session Storage**: PostgreSQL-backed sessions for horizontal scaling

### Cost Optimization
- **Free Tier Usage**: Leverages free tiers of cloud providers
- **Efficient Queries**: Optimized database schema with proper indexing
- **Resource Management**: Connection pooling and query optimization
- **API Usage**: Controlled OpenAI API calls with error handling