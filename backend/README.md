# Benovolent Simple Backend

A simple Python backend server for the Benovolent meeting scheduler frontend. Handles the complete create meeting flow with SQLite database persistence.

## Features

- **Database Persistence**: SQLite database for meetings, members, negotiations
- **REST API**: Complete CRUD operations for meetings and members
- **Negotiation Engine**: AI-powered meeting scheduling with rounds
- **CORS Support**: Full cross-origin support for frontend
- **Comprehensive Logging**: Detailed request/response logging for debugging

## Quick Start

```bash
cd benovolent/backend
python start.py
```

Or run directly:

```bash
cd benovolent/backend
python simple_backend.py
```

## API Endpoints

### Meetings
- `POST /meetings` - Create new meeting
- `GET /meetings/{id}` - Get meeting details

### Members
- `POST /members` - Create member
- `PUT /members/{id}` - Update member
- `GET /members` - List all members

### Negotiation
- `POST /negotiation/start` - Start negotiation for meeting
- `GET /negotiation/status/{meeting_id}` - Get negotiation status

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

## Testing Create Meeting Flow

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
   - Watch backend logs for detailed debugging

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

## Error Handling

Comprehensive error handling for:
- Missing required fields
- Invalid data formats
- Database errors
- Resource not found
- CORS issues