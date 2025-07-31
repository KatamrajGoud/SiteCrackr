import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

// Use development credentials if GitHub OAuth is not configured
const GITHUB_ID = process.env.GITHUB_ID || 'dev-client-id';
const GITHUB_SECRET = process.env.GITHUB_SECRET || 'dev-client-secret';

if (!process.env.GITHUB_ID || !process.env.GITHUB_SECRET) {
  console.warn("GitHub OAuth credentials not provided. Using development mock credentials.");
}

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  return session({
    secret: process.env.SESSION_SECRET || process.env.NEXTAUTH_SECRET || 'fallback-secret-for-dev',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // GitHub OAuth Strategy
  passport.use(new GitHubStrategy({
    clientID: GITHUB_ID,
    clientSecret: GITHUB_SECRET,
    callbackURL: process.env.NODE_ENV === 'production' 
      ? `${process.env.NEXTAUTH_URL || 'https://your-app.vercel.app'}/api/auth/callback/github`
      : "http://localhost:5000/api/auth/callback/github"
  },
  async (accessToken: string, refreshToken: string, profile: any, done: any) => {
    try {
      // Upsert user with GitHub profile data
      const user = await storage.upsertUser({
        id: profile.id.toString(),
        email: profile.emails?.[0]?.value || null,
        firstName: profile.displayName?.split(' ')[0] || null,
        lastName: profile.displayName?.split(' ').slice(1).join(' ') || null,
        profileImageUrl: profile.photos?.[0]?.value || null,
      });
      
      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }));

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });

  // Auth routes
  app.get("/api/auth/signin/github", passport.authenticate("github", {
    scope: ["user:email"]
  }));

  app.get("/api/auth/callback/github", 
    passport.authenticate("github", { failureRedirect: "/login" }),
    (req, res) => {
      // Successful authentication, redirect to dashboard
      res.redirect("/");
    }
  );

  app.get("/api/auth/signout", (req, res) => {
    req.logout(() => {
      res.redirect("/");
    });
  });

  // Legacy routes for compatibility
  app.get("/api/login", (req, res) => {
    res.redirect("/api/auth/signin/github");
  });

  app.get("/api/logout", (req, res) => {
    res.redirect("/api/auth/signout");
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};