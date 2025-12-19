# Real-Time Speaking Partner - Server API

Backend REST API for the Real-Time Speaking Partner application.

## Features

- User authentication and management
- Guest session support
- Practice modes and modules
- Conversation management
- Speech analysis and feedback
- Vocabulary builder
- Speaking tests
- Performance tracking and reports
- User settings management

## Tech Stack

- Node.js + Express
- TypeScript
- Mock database (in-memory)

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Run in development mode
npm run dev

# Build for production
npm run build

# Run production
npm start
```

### Environment Variables

See `.env.example` for required configuration.

## API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### Authentication
- `POST /auth/signup` - Register new user
- `POST /auth/login` - User login
- `POST /auth/logout` - User logout
- `POST /auth/verify-2fa` - Verify 2FA code
- `POST /auth/enable-2fa` - Enable 2FA
- `POST /auth/disable-2fa` - Disable 2FA
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Reset password

#### User Management
- `GET /user/profile` - Get user profile
- `PUT /user/profile` - Update profile
- `DELETE /user/account` - Delete account
- `GET /user/streaks` - Get speaking streaks
- `GET /user/milestones` - Get milestones

#### Guest Sessions
- `POST /guest/session` - Start guest session
- `DELETE /guest/session/:id` - End session

#### Practice Modes
- `GET /practice-modes` - Get all modes
- `GET /practice-modes/:level` - Get by level
- `GET /practice-modules` - Get all modules
- `GET /practice-modules/:topic` - Get by topic

#### Conversations
- `POST /conversation/start` - Start conversation
- `POST /conversation/:id/end` - End conversation
- `PUT /conversation/:id/mode` - Switch mode
- `GET /conversation/:id` - Get details
- `GET /conversation/history` - Get history
- `GET /conversation/:id/recording` - Get recording
- `GET /conversation/examples/questions` - Get examples

#### Analysis & Feedback
- `POST /analysis/speech` - Analyze speech
- `POST /analysis/pronunciation` - Analyze pronunciation
- `POST /analysis/grammar` - Analyze grammar
- `POST /audio/quality-check` - Check audio quality
- `POST /feedback/generate` - Generate feedback
- `GET /feedback/history` - Get feedback history
- `GET /feedback/:id` - Get feedback
- `POST /feedback/voice` - Generate voice feedback

#### Exercises & Tests
- `GET /exercises/suggestions` - Get suggestions
- `GET /exercises/:id` - Get exercise
- `POST /exercises/:id/complete` - Complete exercise
- `GET /exercises` - Get history
- `POST /tests/start` - Start test
- `POST /tests/:id/submit` - Submit test
- `GET /tests/:id/results` - Get results
- `GET /tests` - Get test history

#### Vocabulary
- `POST /vocabulary` - Add word
- `GET /vocabulary` - Get vocabulary
- `PUT /vocabulary/:id` - Update word
- `DELETE /vocabulary/:id` - Delete word
- `GET /vocabulary/session/:sessionId` - Get from session

#### Performance & Reports
- `GET /performance/history` - Get history
- `GET /performance/stats` - Get stats
- `POST /reports/generate` - Generate report
- `GET /reports/weekly` - Get weekly report
- `GET /reports/monthly` - Get monthly report
- `GET /reports/:id` - Get report
- `GET /reports` - Get report history

#### Settings
- `GET /settings` - Get settings
- `PUT /settings` - Update settings
- `PUT /settings/voice` - Update voice settings
- `PUT /settings/audio` - Update audio settings
- `GET /settings/audio` - Get audio settings

## Response Format

All endpoints return JSON in the following format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

Errors return:

```json
{
  "success": false,
  "error": "Error message"
}
```

## TODO

- [ ] Implement JWT authentication
- [ ] Connect to real database (PostgreSQL/MongoDB)
- [ ] Add WebSocket support for real-time conversations
- [ ] Integrate AI services (OpenAI, Whisper, etc.)
- [ ] Add email service for password reset
- [ ] Add proper logging
- [ ] Add request rate limiting
- [ ] Add API documentation (Swagger/OpenAPI)
- [ ] Add tests (unit and integration)

## License

ISC




