// Entry point for hosting: one Node process serves the whole site on one domain.
//   /api/*     → Express API (backend/)
//   /uploads/* → uploaded files (when Cloudinary isn't used)
//   anything else → the React shop built into frontend/dist ("npm run build")
// Settings come from the host's environment variables, or backend/.env.
import "./backend/server.js";
