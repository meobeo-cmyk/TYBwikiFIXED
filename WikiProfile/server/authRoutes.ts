import type { Express } from "express";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import { z } from "zod";
import session from "express-session";

const signupSchema = z.object({
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .regex(/[!@#$%^&*(),.?":{}|<>]/),
});

// Get client IP from request
function getClientIp(req: any): string {
  return req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

export async function registerAuthRoutes(app: Express) {
  // Password signup endpoint with spam detection
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const data = signupSchema.parse(req.body);
      const clientIp = getClientIp(req);

      // Check if username already exists
      const existingUser = await storage.getUserByUsername(data.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // IP-based spam detection
      const recentSignups = await storage.getIpSignupCount(clientIp, 1); // Last 1 hour
      const ipWarnings = await storage.getIpWarnings(clientIp);

      // If 3+ signups from same IP in 1 hour
      if (recentSignups >= 3) {
        // If already warned once, ban the IP
        if (ipWarnings >= 1) {
          console.warn(`[SECURITY] Banning user from IP ${clientIp} - spam account creation`);
          // Hash password first
          const hashedPassword = await bcrypt.hash(data.password, 10);
          // Create user but mark as banned
          const user = await storage.upsertUser({
            id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            username: data.username,
            firstName: data.firstName,
            lastName: data.lastName,
            password: hashedPassword,
            email: `${data.username}@local.pixelswiki`,
            isAdmin: false,
            role: "user",
            isBanned: true,
            banReason: "Spam account creation detected from your IP address",
          });
          
          await storage.logIpActivity(clientIp, user.id, "signup");
          return res.status(403).json({
            message: "Your account has been banned due to spam activity. Please contact support.",
            isBanned: true,
          });
        } else {
          // First warning
          console.warn(`[SECURITY] Warning to IP ${clientIp} - ${recentSignups} signups in 1 hour`);
          await storage.incrementIpWarning(clientIp);
          return res.status(429).json({
            message: "Too many account creation attempts from your IP. Please wait before trying again.",
            warning: true,
            attemptsRemaining: 1,
          });
        }
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);

      // Create user
      const user = await storage.upsertUser({
        id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        username: data.username,
        firstName: data.firstName,
        lastName: data.lastName,
        password: hashedPassword,
        email: `${data.username}@local.pixelswiki`,
        isAdmin: false,
        role: "user",
      });

      // Log successful signup
      await storage.logIpActivity(clientIp, user.id, "signup");

      // Session setup for local users
      (req as any).user = { claims: { sub: user.id }, ...user };
      (req as any).isAuthenticated = () => true;
      
      res.json(user);
    } catch (error: any) {
      console.error("Signup error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid signup data", errors: error.errors });
      }
      res.status(500).json({ message: "Signup failed" });
    }
  });

  // Password login endpoint with ban check
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password, rememberMe } = req.body;
      const clientIp = getClientIp(req);

      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user || !user.password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Check if user is banned
      const isBanned = await storage.checkUserBanned(user.id);
      if (isBanned) {
        await storage.logIpActivity(clientIp, user.id, "login_banned");
        return res.status(403).json({
          message: "Your account is banned. Please contact support.",
          isBanned: true,
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Log successful login
      await storage.logIpActivity(clientIp, user.id, "login");

      // Session setup for local users
      (req as any).user = { claims: { sub: user.id }, ...user };
      (req as any).isAuthenticated = () => true;
      
      // If rememberMe is true, extend session cookie expiry (30 days)
      if (rememberMe) {
        (req as any).session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days in ms
      }
      
      res.json(user);
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
}
