# Database Schema Documentation

## Overview

This document describes the complete database schema for the Real-Time Speaking Partner application. The schema is designed to support all functional requirements (FR1-FR24) and non-functional requirements (NFR1-NFR8) outlined in REQUIREMENTS.md.

## Schema Design Philosophy

1. **Normalization**: The schema follows 3NF (Third Normal Form) to minimize redundancy
2. **Performance**: Strategic indexes on frequently queried fields
3. **Scalability**: Supports both registered users and guest sessions
4. **Audit Trail**: Timestamps and activity logs for all major entities
5. **Flexibility**: JSON fields for extensible data structures

## Entity Relationship Diagram

```
Users (1) ─── (∞) Conversations
Users (1) ─── (∞) SpeechAnalyses  
Users (1) ─── (∞) Vocabulary
Users (1) ─── (∞) PerformanceEntries
Users (1) ─── (1) UserSettings
Users (1) ─── (∞) TestSubmissions
Users (1) ─── (∞) Feedback

Conversations (1) ─── (∞) Messages
Conversations (1) ─── (∞) SpeechAnalyses
Conversations (∞) ─── (1) PracticeModes

SpeechAnalyses (1) ─── (∞) Feedback

Tests (1) ─── (∞) TestQuestions
Tests (1) ─── (∞) TestSubmissions

TestSubmissions (1) ─── (∞) TestResponses
TestSubmissions (1) ─── (1) TestResults

GuestSessions (1) ─── (∞) Conversations
```

## Core Tables

### 1. Users (FR1 - Authentication & User Management)

**Purpose**: Store user accounts and authentication data

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Unique user identifier | UUID |
| email | string (unique) | User email for login | FR1, indexed |
| password | string | Bcrypt hashed password | NFR4 (hashed) |
| name | string | User's full name | FR1 |
| has2FA | boolean | Two-factor auth enabled | FR1 |
| twoFactorSecret | string? | 2FA secret key | FR1 |
| preferredLanguage | enum | 'en' or 'tr' | NFR6 |
| cefrLevel | enum | A1-C2 | FR8 |
| createdAt | timestamp | Account creation date | - |
| updatedAt | timestamp | Last profile update | - |

**Indexes**:
- PRIMARY KEY (id)
- UNIQUE INDEX (email)
- INDEX (createdAt)

---

### 2. GuestSessions (FR2 - Guest Mode)

**Purpose**: Track guest users without permanent storage

| Field | Type | Description |
|-------|------|-------------|
| id | string (PK) | Session identifier |
| sessionId | string (unique) | Public session ID |
| ipAddress | string? | User IP (optional) |
| createdAt | timestamp | Session start |
| expiresAt | timestamp | Auto-expire time |

**Note**: Guest data (conversations, messages) are not permanently stored per FR2.

---

### 3. Conversations (FR4, FR7, FR18 - Voice Sessions)

**Purpose**: Track speaking practice sessions

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Conversation ID | - |
| userId | string (FK)? | User or null for guest | FR2 |
| guestSessionId | string (FK)? | Guest session reference | FR2 |
| practiceModeId | string (FK) | Daily/Interview/Academic | FR3 |
| mode | enum | 'free' or 'guided' | FR18 |
| status | enum | active/ended/paused | - |
| startedAt | timestamp | Session start | FR7 |
| endedAt | timestamp? | Session end | FR7 |
| duration | integer? | Duration in seconds | NFR3 (max 2 min) |
| recordingUrl | string? | Audio recording URL | FR7 |
| averageScore | float? | Overall session score | - |

**Indexes**:
- PRIMARY KEY (id)
- INDEX (userId, startedAt)
- INDEX (status)
- FOREIGN KEY (userId) -> Users(id)
- FOREIGN KEY (guestSessionId) -> GuestSessions(id)

---

### 4. ConversationMessages (FR12, FR20, FR21, FR22)

**Purpose**: Store individual messages in conversations

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Message ID | - |
| conversationId | string (FK) | Parent conversation | - |
| role | enum | 'user' or 'ai' | - |
| content | text | Message text | FR12 (transcription) |
| audioUrl | string? | User audio URL | - |
| transcription | string? | Real-time transcript | FR20 |
| timestamp | timestamp | Message time | - |
| sequence | integer | Message order | - |

**Special Cases**:
- **FR21**: First message is always AI greeting
- **FR22**: Example questions stored separately

**Indexes**:
- PRIMARY KEY (id)
- INDEX (conversationId, sequence)
- FOREIGN KEY (conversationId) -> Conversations(id)

---

### 5. SpeechAnalyses (FR5 - Speech Analysis)

**Purpose**: Store AI analysis of user speech

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Analysis ID | - |
| conversationId | string (FK) | Related conversation | - |
| userId | string (FK) | User reference | - |
| audioUrl | string | Audio file analyzed | - |
| transcript | text | Speech-to-text result | FR5 |
| pronunciationScore | integer | 0-100 | FR5 |
| fluencyScore | integer | 0-100 | FR5 |
| grammarScore | integer | 0-100 | FR5 |
| vocabularyScore | integer | 0-100 | - |
| overallScore | integer | 0-100 | - |
| pronunciation | json | Detailed pronunciation data | FR5 |
| fluency | json | Detailed fluency data | FR5 |
| grammar | json | Detailed grammar data | FR5 |
| analyzedAt | timestamp | Analysis time | - |

**JSON Structures**:

```typescript
pronunciation: {
  accuracy: number,
  mispronounced: Array<{
    word: string,
    expected: string,
    actual: string,
    position: number
  }>,
  phonemeErrors: Array<{
    phoneme: string,
    count: number
  }>
}

fluency: {
  wordsPerMinute: number,
  pauseCount: number,
  fillerWords: Array<{ word: string, count: number }>
}

grammar: {
  errors: Array<{
    type: string,
    message: string,
    suggestion: string,
    position: number
  }>
}
```

**Indexes**:
- PRIMARY KEY (id)
- INDEX (userId, analyzedAt)
- INDEX (conversationId)
- FOREIGN KEY (userId) -> Users(id)
- FOREIGN KEY (conversationId) -> Conversations(id)

---

### 6. Feedback (FR6, FR14 - AI Feedback)

**Purpose**: Store AI-generated feedback on performance

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Feedback ID | - |
| userId | string (FK) | User reference | - |
| conversationId | string (FK) | Related conversation | FR6 |
| analysisId | string (FK) | Related analysis | FR6 |
| type | enum | 'text' or 'voice' | FR14 |
| content | text | Feedback text | FR6 |
| voiceUrl | string? | Audio feedback URL | FR14 |
| strengths | json array | Positive points | FR6 |
| improvements | json array | Areas to improve | FR6 |
| recommendations | json array | Suggested actions | - |
| createdAt | timestamp | Feedback generation time | - |

**Indexes**:
- PRIMARY KEY (id)
- INDEX (userId, createdAt)
- INDEX (conversationId)
- FOREIGN KEY (userId) -> Users(id)
- FOREIGN KEY (analysisId) -> SpeechAnalyses(id)

---

### 7. Vocabulary (FR13 - Vocabulary Builder)

**Purpose**: User's personal vocabulary collection

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Vocabulary item ID | - |
| userId | string (FK) | User reference | - |
| word | string | English word | FR13 |
| translation | string | Turkish translation | FR13 |
| pronunciation | string | IPA notation | - |
| definition | text | English definition | FR13 |
| example | text | Example sentence | FR13 |
| category | string | business/daily/academic | - |
| difficulty | enum | A1-C2 | - |
| isFavorite | boolean | User favorited | - |
| masteryLevel | enum | learning/practicing/mastered | - |
| learnedInConversationId | string (FK)? | Source conversation | FR13 |
| createdAt | timestamp | Added date | - |
| reviewCount | integer | Times reviewed | - |
| lastReviewedAt | timestamp? | Last review | - |

**Indexes**:
- PRIMARY KEY (id)
- UNIQUE INDEX (userId, word)
- INDEX (userId, nextReviewAt) -- For spaced repetition
- FOREIGN KEY (userId) -> Users(id)
- FOREIGN KEY (learnedInConversationId) -> Conversations(id)

---

### 8. SpeakingTests (FR10 - Speaking Tests)

**Purpose**: Standardized speaking assessments

| Field | Type | Description |
|-------|------|-------------|
| id | string (PK) | Test ID |
| title | string | Test name |
| description | text | Test description |
| level | enum | A1-C2 CEFR level |
| duration | integer | Test duration (minutes) |
| totalQuestions | integer | Number of questions |
| passingScore | integer | Minimum score to pass |
| isActive | boolean | Test availability |

**Related Table**: TestQuestions
- Stores individual questions for each test
- Each question has: prompt, timeLimit, expectedLength

---

### 9. TestSubmissions & TestResults (FR10)

**Purpose**: Track user test attempts and scores

**TestSubmissions**:
- Links user to test
- Tracks submission status and timing

**TestResults**:
- Detailed scoring breakdown
- Overall and per-skill scores
- CEFR level assessment
- Detailed feedback and recommendations

---

### 10. PerformanceEntries (FR17 - Performance History)

**Purpose**: Time-series performance data

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Entry ID | - |
| userId | string (FK) | User reference | - |
| date | date | Performance date (YYYY-MM-DD) | FR17 |
| conversationId | string (FK)? | Related conversation | - |
| duration | integer | Practice duration (minutes) | FR17 |
| pronunciationScore | integer | 0-100 | - |
| fluencyScore | integer | 0-100 | - |
| grammarScore | integer | 0-100 | - |
| overallScore | integer | 0-100 | FR17 |
| practiceMode | enum | daily/interview/academic | - |
| level | enum | A1-C2 | - |

**Indexes**:
- PRIMARY KEY (id)
- INDEX (userId, date)
- FOREIGN KEY (userId) -> Users(id)

---

### 11. ProgressReports (FR23, FR24 - Reports)

**Purpose**: Weekly/monthly progress summaries

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Report ID | - |
| userId | string (FK) | User reference | - |
| type | enum | weekly/monthly/custom | FR23 |
| startDate | date | Report period start | FR23 |
| endDate | date | Report period end | FR23 |
| generatedAt | timestamp | Generation time | - |
| summary | json | Summary statistics | FR23 |
| performanceGraph | json | Chart data | FR24 |
| strengths | json array | Strong areas | - |
| areasForImprovement | json array | Weak areas | - |
| recommendations | json array | Suggestions | - |

**Indexes**:
- PRIMARY KEY (id)
- INDEX (userId, type, generatedAt)
- FOREIGN KEY (userId) -> Users(id)

---

### 12. UserSettings (FR15, FR19, FR11 - Settings)

**Purpose**: User preferences and configuration

| Field | Type | Description | Requirements |
|-------|------|-------------|--------------|
| id | string (PK) | Settings ID | - |
| userId | string (FK, unique) | User reference | - |
| voice | json | AI voice settings | FR11 |
| audio | json | Microphone settings | FR15, FR16 |
| general | json | UI/language settings | FR19, NFR6 |
| privacy | json | Privacy preferences | - |
| updatedAt | timestamp | Last update | - |

**JSON Structures**:

```typescript
voice: {
  accent: 'us' | 'uk' | 'au' | 'neutral',  // FR11
  speed: number (0.5-2.0),                   // FR11
  pitch: number (0.5-2.0)                    // FR11
}

audio: {
  microphoneSensitivity: number (0-100),     // FR15
  echoCancellation: boolean,                  // FR16
  noiseReduction: boolean,                    // FR16
  autoGainControl: boolean                    // FR16
}

general: {
  language: 'en' | 'tr',                      // NFR6
  theme: 'light' | 'dark' | 'auto',
  notifications: boolean
}
```

**Indexes**:
- PRIMARY KEY (id)
- UNIQUE INDEX (userId)
- FOREIGN KEY (userId) -> Users(id)

---

## Auxiliary Tables

### Exercises (FR9)
- Corrective exercises based on weaknesses
- Exercise completions tracked per user

### Milestones (FR7)
- Achievement definitions
- User milestone completions (streaks, scores, etc.)

### PasswordResetTokens (NFR2)
- 6-digit codes with 3-minute expiry
- One-time use tokens

### AudioFiles (NFR8)
- File storage metadata
- Links to S3/Azure/local storage

### ActivityLogs
- User activity tracking
- Audit trail for all major actions

---

## Data Retention & Privacy

### Guest Users (FR2)
- Data NOT permanently stored
- Automatically purged after session expiration
- No historical records kept

### Registered Users (NFR8)
- All data stored indefinitely unless user deletes account
- Users can request data export
- Account deletion removes all associated data

### Audio Recordings (FR7)
- Stored for registered users
- Temporary storage for guests (auto-delete after session)
- Optional user setting to disable recording storage

---

## Performance Optimization

### Critical Indexes

```sql
-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created ON users(created_at);

-- Conversations
CREATE INDEX idx_conv_user_date ON conversations(user_id, started_at);
CREATE INDEX idx_conv_status ON conversations(status);

-- Speech Analyses
CREATE INDEX idx_analysis_user_date ON speech_analyses(user_id, analyzed_at);
CREATE INDEX idx_analysis_conv ON speech_analyses(conversation_id);

-- Vocabulary
CREATE UNIQUE INDEX idx_vocab_user_word ON vocabulary(user_id, word);
CREATE INDEX idx_vocab_review ON vocabulary(user_id, next_review_at);

-- Performance
CREATE INDEX idx_perf_user_date ON performance_entries(user_id, date);

-- Reports
CREATE INDEX idx_reports_user_type ON progress_reports(user_id, type, generated_at);
```

### Query Optimization

1. **Dashboard queries**: Pre-aggregate statistics
2. **Performance history**: Partition by date
3. **Vocabulary lookups**: Composite index on (userId, word)
4. **Report generation**: Background job queue

---

## Migration Strategy

### Phase 1: MVP (Current)
- Mock in-memory database
- All types defined
- API endpoints functional

### Phase 2: Database Implementation
- PostgreSQL with TypeORM or Prisma
- Migrate schema from types
- Implement indexes
- Set up backups

### Phase 3: Optimization
- Add caching layer (Redis)
- Implement read replicas
- Set up CDN for audio files
- Add database partitioning

---

## Compliance & Security

### Password Storage (NFR4)
- Bcrypt with salt rounds = 10
- Never store plain text
- Enforce strong password policy

### HTTPS (NFR5)
- All API calls over HTTPS in production
- SSL/TLS certificates

### Data Encryption
- Passwords: Bcrypt hashed
- Sensitive data: Encrypted at rest
- Audio files: Secure storage with signed URLs

### GDPR Compliance
- User data export
- Right to deletion
- Data processing consent
- Clear privacy policy

---

## Testing Data

The mock database includes seeded data for:
- 3 practice modes (Daily, Interview, Academic)
- 3 practice modules with different levels
- 2 sample exercises
- 1 sample speaking test

This allows immediate testing without database setup.

---

## Future Enhancements

1. **Spaced Repetition**: Vocabulary review scheduling
2. **Social Features**: Friend comparisons, leaderboards
3. **Gamification**: More achievements, XP system
4. **Analytics**: Advanced reporting, ML insights
5. **Content Management**: Admin panel for exercises/tests
6. **Multi-language**: Support for languages beyond Turkish/English

---

**Last Updated**: 2025-12-14
**Schema Version**: 1.0.0




