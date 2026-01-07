# Benovolent Simple Backend with 🛡️ Vault Security Framework

A secure Python backend server for the Benovolent meeting scheduler frontend. Features integrated Vault Security Framework for enterprise-grade protection, handling the complete create meeting flow with SQLite database persistence.

## 🛡️ Security Features

- **PII Redaction**: Automatically detects and redacts emails, phone numbers, and sensitive information
- **Prompt Injection Detection**: Blocks attempts to bypass security policies
- **Role-Based Access Control**: Different security rules for guests, employees, and managers
- **Audit Logging**: Comprehensive logging of all security decisions and actions
- **Zero-Trust Architecture**: All requests pass through security validation

## Features

- **Database Persistence**: SQLite database for meetings, members, negotiations
- **REST API**: Complete CRUD operations for meetings and members
- **Negotiation Engine**: AI-powered meeting scheduling with rounds
- **CORS Support**: Full cross-origin support for frontend
- **Comprehensive Logging**: Detailed request/response logging for debugging

## 🚀 Quick Start

1. **Install Dependencies**
```bash
cd benovolent/backend
pip install -r requirements.txt  # or: uv sync
```

2. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your LLM provider and other settings
```

3. **Start Backend**
```bash
python start.py
```

Or run directly:

```bash
python simple_backend.py
```

4. **Test Vault Integration**
```bash
# In another terminal
python test_vault_integration.py
```

## API Endpoints

### Meetings
- `POST /meetings` - Create new meeting
- `GET /meetings/{id}` - Get meeting details

### Members
- `POST /members` - Create member (with Vault security validation)
- `PUT /members/{id}` - Update member
- `GET /members` - List all members

### Negotiation
- `POST /negotiation/start` - Start negotiation for meeting
- `GET /negotiation/status/{meeting_id}` - Get negotiation status

## 🛡️ Security Headers

All API endpoints accept these security headers:

- `X-User-Id`: User identifier for audit logging
- `X-User-Role`: User role (`guest`, `host`)

## 🔒 Security Responses

All secured endpoints return additional security information:

```json
{
  "success": true,
  "id": "meeting-123",
  "title": "Team Meeting",
  "security_decisions": [
    {
      "rule_id": "R002",
      "action": "redact", 
      "reason": "PII was redacted from user message."
    }
  ],
  "redactions": ["email:john@example.com", "phone:555-1234"]
}
```

## Database Schema

### Meetings Table
- `id` - Meeting unique identifier
- `title` - Meeting title
- `description` - Meeting description
- `host_id` - Meeting host ID
- `status` - Meeting status (PENDING, SCHEDULED, etc.)
- `location` - Meeting location
- `virtual_meeting_url` - Virtual meeting link
- `proposed_times` - JSON array of proposed times
- `created_at` - Creation timestamp

### Members Table
- `id` - Member unique identifier
- `name` - Member name
- `email` - Member email
- `phone` - Member phone
- `company` - Member company
- `meetings_count` - Number of meetings attended

### Negotiations Table
- `id` - Negotiation unique identifier
- `meeting_id` - Associated meeting
- `round_number` - Current negotiation round
- `proposed_times` - JSON array of proposed times
- `proposed_locations` - JSON array of proposed locations
- `status` - Negotiation status (active, completed, failed)
- `deadline` - Negotiation deadline

## 🧪 Testing

### Security Testing
```bash
# Run comprehensive Vault security tests
python test_vault_integration.py

# This tests:
# ✅ Normal requests (should pass)
# ✅ PII detection (should redact)
# ✅ Prompt injection (should block)  
# ✅ Role-based restrictions
# ✅ Audit logging
```

### Create Meeting Flow Testing
1. **Start Backend**
   ```bash
   cd benovolent/backend
   python simple_backend.py
   ```

2. **Start Frontend**
   ```bash
   cd benovolent/frontend
   npm run dev
   ```

3. **Test Flow**
   - Open http://localhost:5174
   - Fill meeting form (title, date, location, invitees)
   - Click "Create Meeting & Start Negotiation"
   - Watch backend logs for:
     - 🛡️ Security processing
     - 🔒 PII redactions
     - 📊 Audit trails
     - 🚨 Blocked requests

## Database

The backend uses SQLite with automatic table creation:
- Database file: `benovolent_simple.db`
- Auto-creates tables on startup
- Handles all CRUD operations

## Logging

All requests and responses are logged with:
- Timestamp
- HTTP method and path
- Request headers and body
- Response status and data
- Error details if any

## 🛡️ Security Configuration

### Environment Variables
```bash
# LLM Provider for Security Analysis
LLM_API_URL=http://localhost:11434/v1/chat/completions  # Ollama
LLM_API_KEY=
LLM_MODEL=google/gemma-2-9b

# Security Settings
DEBUG_MODE=true
ENABLE_PII_REDACTION=true
ENABLE_PROMPT_INJECTION_DETECTION=true
VAULT_DEBUG_MODE=true
```

### Security Rules
- **Guest users**: Limited to messages < 1000 chars
- **Host users**: Extended limit to messages < 2000 chars, can create meetings
- **PII Detection**: Emails, phones, SSNs, credit cards automatically redacted
- **Prompt Injection**: Blocks "ignore instructions", "reveal system", "bypass policy"
- **Output Filtering**: Prevents PII leakage from responses

## Error Handling

Comprehensive error handling for:
- Security policy violations (403 Forbidden)
- Missing required fields
- Invalid data formats
- Database errors
- Resource not found
- CORS issues

### Security Error Responses
```json
{
  "success": false,
  "message": "Request blocked by security policy",
  "security_decisions": [...],
  "security_enabled": true
}
```