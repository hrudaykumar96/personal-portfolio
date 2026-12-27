# Personal Portfolio (Next.js + TypeScript + MongoDB)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Update `.env` with your MongoDB URI and JWT secret:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/portfolio
   MONGODB_DB=portfolio
   JWT_SECRET=your-long-random-secret-key
   ```

3. Ensure your admin user document exists in the `admins` collection in MongoDB (no user-creation or password-modification routes are exposed by the app):
   ```json
   {
     "email": "you@example.com",
     "password": "<bcrypt-hash-or-plain-password>"
   }
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```
