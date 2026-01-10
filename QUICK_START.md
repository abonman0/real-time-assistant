# Quick Start Guide - Authentication Testing

## Prerequisites

- Node.js installed
- Both frontend and backend dependencies installed

## Step 1: Configure Environment Variables

### Frontend (.env in project root)

Create a `.env` file with:

```env
VITE_API_URL=http://localhost:3001/api
VITE_ENV=development
```

### Backend (server/.env)

Create a `server/.env` file with:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
TWO_FA_ISSUER=SpeakAI
```

## Step 2: Start the Servers

### Terminal 1 - Backend Server

```bash
cd server
npm run dev
```

Expected output:

```
🚀 Server is running on port 3001
📍 API URL: http://localhost:3001
🏥 Health check: http://localhost:3001/health
⚙️  Environment: development
✨ Ready to accept requests
```

### Terminal 2 - Frontend Development Server

```bash
npm run dev
```

Expected output:

```
VITE ready in XXX ms
➜  Local:   http://localhost:5173/
```

## Step 3: Test Authentication

### Quick Test Scenario

1. Open http://localhost:5173 in your browser
2. Click **"Get Started"** button
3. Fill in the signup form:
   - **Name**: Test User
   - **Email**: test@example.com
   - **Password**: Test1234
   - **Confirm Password**: Test1234
   - ✅ Check "Enable 2FA" (optional)
   - ✅ Check "Accept Terms"
4. Click **"Create Account"**
5. You should see a success screen
6. If 2FA was enabled, you'll see a QR code
7. Click **"Continue to Login"**
8. Enter the same credentials
9. If 2FA is enabled, enter any 6-digit code (e.g., "123456")
10. You should be redirected to the dashboard!

### Test Logout

1. Click your profile in the top right
2. Click "Logout"
3. Confirm logout
4. You should be back to the landing page

### Test Password Reset

1. Click "Log In"
2. Click "Forgot password?"
3. Enter email: test@example.com
4. Click "Send Reset Code"
5. Check the backend terminal - you'll see the reset code printed
6. Success message should appear

## Troubleshooting

### Backend not connecting

- Check if port 3001 is available
- Verify `.env` file exists in server directory
- Check CORS_ORIGIN matches frontend URL

### Frontend not connecting to backend

- Check if VITE_API_URL is correct in `.env`
- Verify backend is running on port 3001
- Check browser console for CORS errors

### 2FA not working

- Any 6-digit code works in development (e.g., "123456")
- Make sure you're entering exactly 6 digits

### User ID not persisting

- Check browser localStorage (F12 > Application > Local Storage)
- Look for `userId` key
- Try clearing localStorage and logging in again

## Debug Tips

### Check Backend Logs

The backend logs all requests:

```
2025-12-14T10:30:00.000Z - POST /api/auth/login
API: Login attempt { email: 'test@example.com', ... }
```

### Check Browser Console

Open DevTools (F12) and check Console for:

- API responses
- Login success messages
- 2FA verification status
- User profile data

### Check localStorage

F12 > Application > Local Storage > http://localhost:5173

- `userId` - Should contain user ID after login
- `theme` - Dark/light mode preference
- `isGuest` - If in guest mode

### Check API Responses

F12 > Network tab

- Filter by "XHR"
- Look for /api/auth/login, /api/auth/signup, etc.
- Check response status and data

## Common Test Scenarios

### 1. Signup → Login → Dashboard

✅ Tests: User creation, password hashing, login flow, dashboard access

### 2. Signup with 2FA → Login with 2FA → Dashboard

✅ Tests: 2FA enable, QR code display, 2FA verification, secure login

### 3. Login → Logout → Login Again

✅ Tests: Session management, localStorage clearing, re-authentication

### 4. Forgot Password → Reset → Login

✅ Tests: Password reset flow, code generation, password update

### 5. Try as Guest → Use App → Logout

✅ Tests: Guest session, limited access, guest cleanup

## Success Criteria

✅ All authentication forms work without errors
✅ Backend API calls succeed (check Network tab)
✅ User data persists in localStorage
✅ Dashboard loads after successful login
✅ Logout properly clears authentication state
✅ Error messages display for invalid inputs
✅ 2FA flow works correctly
✅ Password reset sends codes

## Need Help?

Check these files for implementation details:

- **API Service**: `src/services/api.ts`
- **Login Modal**: `src/components/LoginModal.tsx`
- **Signup Modal**: `src/components/SignupModal.tsx`
- **2FA Modal**: `src/components/TwoFactorModal.tsx`
- **Auth Context**: `src/contexts/AuthContext.tsx`
- **Backend Auth**: `server/src/controllers/auth.controller.ts`
- **Full Documentation**: `AUTH_IMPLEMENTATION.md`

Happy testing! 🚀
