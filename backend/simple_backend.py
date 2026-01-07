"""
Simple backend server for Benovolent frontend.
Handles create meeting functionality with basic in-memory storage.
Run with: python simple_backend.py
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import urllib.parse
from datetime import datetime, timedelta
import uuid
import sqlite3
import os
import requests
import time
from vault_integration import get_vault_security

# Database setup
DB_FILE = "benovolent_simple.db"


def init_database():
    """Initialize SQLite database"""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # Users table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT,
            created_at TEXT NOT NULL
        )
    """)

    # Meetings table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            host_id TEXT NOT NULL,
            status TEXT DEFAULT 'PENDING',
            selected_time TEXT,
            duration INTEGER DEFAULT 60,
            location TEXT,
            virtual_meeting_url TEXT,
            meeting_type TEXT DEFAULT 'general',
            privacy_level TEXT DEFAULT 'PRIVATE',
            proposed_times TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)

    # Invitees table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS invitees (
            id TEXT PRIMARY KEY,
            meeting_id TEXT NOT NULL,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            company TEXT,
            response_status TEXT DEFAULT 'PENDING',
            created_at TEXT NOT NULL,
            FOREIGN KEY (meeting_id) REFERENCES meetings (id)
        )
    """)

    # Members table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS members (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL,
            company TEXT,
            meetings_count INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
    """)

    # Negotiations table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS negotiations (
            id TEXT PRIMARY KEY,
            meeting_id TEXT NOT NULL,
            round_number INTEGER DEFAULT 1,
            proposed_times TEXT,
            proposed_locations TEXT,
            deadline TEXT,
            status TEXT DEFAULT 'active',
            consensus_reached BOOLEAN DEFAULT FALSE,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (meeting_id) REFERENCES meetings (id)
        )
    """)

    # Negotiation responses table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS negotiation_responses (
            id TEXT PRIMARY KEY,
            negotiation_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            time_preferences TEXT,
            location_preferences TEXT,
            additional_notes TEXT,
            submitted_at TEXT NOT NULL,
            FOREIGN KEY (negotiation_id) REFERENCES negotiations (id)
        )
    """)

    conn.commit()
    conn.close()
    print("📦 Database initialized successfully")


def get_db_connection():
    """Get database connection"""
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def log_request(method, path, body=None, headers=None):
    """Log incoming requests for debugging"""
    print(f"\n{'=' * 60}")
    print(f"🔧 {method} {path}")
    print(f"🕐 {datetime.now().isoformat()}")
    if headers:
        print(f"📡 Headers: {dict(headers)}")
    if body:
        print(f"📤 Body: {body}")
    print("=" * 60)


"""

"""


def send_whatsapp_message(phone, message):
    """Send WhatsApp message using WAHA API"""
    # WAHA API configuration
    url = "http://localhost:3000/api/sendText"
    headers = {
        "Content-Type": "application/json",
        "X-Api-Key": "4ed824a8ad8e493f83ea34f53f0b3be6",
    }

    # Format phone number for WAHA (e.g., 910987654321@c.us)
    chat_id = f"{phone}@c.us"

    payload = {"session": "default", "chatId": chat_id, "text": message}

    print(f"📲 Attempting to send WhatsApp to {chat_id}...")

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=10)
        response.raise_for_status()  # Raise exception for bad status codes

        print(f"✅ WhatsApp message sent to {chat_id}: {response.status_code}")
        print(f"📄 Response: {response.json()}")

        # Add a short delay to avoid overwhelming the API
        time.sleep(1)
        return True

    except requests.exceptions.RequestException as e:
        print(f"❌ FAILED to send WhatsApp to {chat_id}: {e}")
        return False


class SimpleBackendHandler(BaseHTTPRequestHandler):
    def send_json_response(self, data, status=200):
        """Send JSON response"""
        self.send_response(status)
        self.send_header("Content-type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header(
            "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"
        )
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

        response_json = json.dumps(data, indent=2)
        print(f"📡 RESPONSE ({status}): {response_json}")
        self.wfile.write(response_json.encode())

    def do_OPTIONS(self):
        """Handle CORS preflight"""
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header(
            "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"
        )
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_POST(self):
        """Handle POST requests"""
        content_length = int(self.headers.get("Content-Length", 0))
        if content_length > 0:
            post_data = self.rfile.read(content_length)
            body = post_data.decode("utf-8")

            try:
                data = json.loads(body) if body else {}
            except json.JSONDecodeError:
                data = {}
        else:
            data = {}

        # Route handling
        if self.path == "/meetings":
            log_request("POST", "/meetings", data, self.headers)
            self.handle_create_meeting(data)
        elif self.path == "/members":
            log_request("POST", "/members", data, self.headers)
            self.handle_create_member(data)
        elif self.path == "/negotiation/start":
            log_request("POST", "/negotiation/start", data, self.headers)
            self.handle_start_negotiation(data)
        else:
            log_request("POST", self.path, data, self.headers)
            self.send_json_response({"error": "Endpoint not found"}, 404)

    def do_PUT(self):
        """Handle PUT requests"""
        content_length = int(self.headers.get("Content-Length", 0))
        if content_length > 0:
            post_data = self.rfile.read(content_length)
            body = post_data.decode("utf-8")

            try:
                data = json.loads(body) if body else {}
            except json.JSONDecodeError:
                data = {}
        else:
            data = {}

        # Route handling
        if self.path.startswith("/members/"):
            member_id = self.path.split("/")[-1]
            log_request("PUT", f"/members/{member_id}", data, self.headers)
            self.handle_update_member(member_id, data)
        else:
            log_request("PUT", self.path, data, self.headers)
            self.send_json_response({"error": "Endpoint not found"}, 404)

    def do_GET(self):
        """Handle GET requests"""
        if self.path == "/members":
            log_request("GET", "/members", headers=self.headers)
            self.handle_list_members()
        elif self.path.startswith("/negotiation/status/"):
            meeting_id = self.path.split("/")[-1]
            log_request(
                "GET", f"/negotiation/status/{meeting_id}", headers=self.headers
            )
            self.handle_get_negotiation_status(meeting_id)
        elif self.path.startswith("/meetings/"):
            meeting_id = self.path.split("/")[-1]
            log_request("GET", f"/meetings/{meeting_id}", headers=self.headers)
            self.handle_get_meeting(meeting_id)
        else:
            log_request("GET", self.path, headers=self.headers)
            self.send_json_response({"error": "Endpoint not found"}, 404)

    def handle_create_meeting(self, data):
        """Handle meeting creation with Vault security"""
        print(f"🎯 CREATING MEETING")
        print(f"📥 Data: {json.dumps(data, indent=2)}")

        # Extract user info from headers
        user_id = (
            self.headers.get("X-User-Id", "anonymous")
            if hasattr(self, "headers")
            else "anonymous"
        )
        user_role = (
            self.headers.get("X-User-Role", "guest")
            if hasattr(self, "headers")
            else "guest"
        )
        user_data = {"id": user_id, "role": user_role}

        # Apply Vault security validation
        vault_security = get_vault_security(debug_mode=True)
        sanitized_data, security_decisions = vault_security.validate_meeting_data(
            user_data, data
        )

        # Check if request was blocked by Vault
        if any(decision.get("action") == "block" for decision in security_decisions):
            error_msg = "Request blocked by security policy"
            print(f"🛡️ VAULT BLOCKED: {error_msg}")
            self.send_json_response(
                {
                    "success": False,
                    "detail": error_msg,
                    "security_decisions": security_decisions,
                },
                403,
            )
            return

        # Use sanitized data for further processing
        data = sanitized_data

        # Basic validation
        required_fields = ["title", "invitee_emails", "location"]
        missing_fields = [field for field in required_fields if not data.get(field)]

        if missing_fields:
            error_msg = f"Missing required fields: {missing_fields}"
            print(f"❌ VALIDATION ERROR: {error_msg}")
            self.send_json_response({"success": False, "detail": error_msg}, 400)
            return

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Generate meeting ID
            meeting_id = str(uuid.uuid4())
            print(f"🆔 Generated meeting ID: {meeting_id}")

            # Insert meeting
            now = datetime.now().isoformat()
            cursor.execute(
                """
                INSERT INTO meetings (
                    id, title, description, host_id, status, duration, location,
                    virtual_meeting_url, meeting_type, privacy_level, proposed_times,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
                (
                    meeting_id,
                    data.get("title"),
                    data.get("description", ""),
                    "demo_user",  # hardcoded host for demo
                    data.get("status", "PENDING"),
                    data.get("duration", 60),
                    data.get("location"),
                    data.get("virtual_meeting_url"),
                    data.get("meeting_type", "general"),
                    data.get("privacy_level", "PRIVATE"),
                    json.dumps(data.get("proposed_times", [])),
                    now,
                    now,
                ),
            )

            # Insert invitees
            invitee_names = []
            for i, email in enumerate(data.get("invitee_emails", [])):
                invitee_id = str(uuid.uuid4())
                cursor.execute(
                    """
                    INSERT INTO invitees (id, meeting_id, name, email, phone, company, response_status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                    (
                        invitee_id,
                        meeting_id,
                        f"Invitee {i + 1}",  # Default name
                        email,
                        "",
                        "",
                        "PENDING",
                        now,
                    ),
                )
                invitee_names.append(f"Invitee {i + 1}")

            #
            # ─────── SEND WHATSAPP NOTIFICATIONS ───────
            #

            print("\n📲 Starting WhatsApp notification process...")
            notified_invitees = []

            for email in data.get("invitee_emails", []):
                # Find member by email to get phone number
                cursor.execute("SELECT phone FROM members WHERE email = ?", (email,))
                member = cursor.fetchone()

                if member and member["phone"]:
                    phone_number = member["phone"]
                    print(f"📞 Found phone number for {email}: {phone_number}")

                    # Construct message
                    meeting_title = data.get("title")
                    meeting_time = "TBD"  # Placeholder
                    message = (
                        f"👋 Hello! You've been invited to the meeting: '{meeting_title}'.\n\n"
                        f"We will coordinate a time that works best for everyone.\n\n"
                        f"Best,\nThe Benovolent Team"
                    )

                    # Send WhatsApp message
                    if send_whatsapp_message(phone_number, message):
                        notified_invitees.append(email)
                else:
                    print(
                        f"🤷 No phone number found for {email}, skipping notification."
                    )

            print(f"📣 Notified invitees: {notified_invitees}")

            conn.commit()
            conn.close()

            print(f"✅ Meeting created: {meeting_id}")
            print(f"👥 Invitees added: {len(invitee_names)}")

            # Return meeting data with security info
            meeting_response = {
                "success": True,
                "id": meeting_id,
                "title": data.get("title"),
                "description": data.get("description", ""),
                "invitee_emails": data.get("invitee_emails", []),
                "duration": data.get("duration", 60),
                "meeting_type": data.get("meeting_type", "general"),
                "privacy_level": data.get("privacy_level", "PRIVATE"),
                "location": data.get("location"),
                "virtual_meeting_url": data.get("virtual_meeting_url"),
                "proposed_times": data.get("proposed_times", []),
                "status": data.get("status", "PENDING"),
                "host_id": "demo_user",
                "created_at": now,
                "updated_at": now,
                "security_decisions": security_decisions,
                "redactions": sanitized_data.get("redactions", []),
            }

            # Log security report
            security_report = vault_security.create_security_report(
                sanitized_data, security_decisions
            )
            print(f"🛡️ SECURITY REPORT: {security_report}")

            self.send_json_response(meeting_response)

        except Exception as e:
            print(f"❌ ERROR creating meeting: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)

    def handle_create_member(self, data):
        """Handle member creation with Vault security"""
        print(f"🎯 CREATING MEMBER")
        print(f"📥 Data: {json.dumps(data, indent=2)}")

        # Extract user info from headers
        user_id = (
            self.headers.get("X-User-Id", "anonymous")
            if hasattr(self, "headers")
            else "anonymous"
        )
        user_role = (
            self.headers.get("X-User-Role", "guest")
            if hasattr(self, "headers")
            else "guest"
        )
        user_data = {"id": user_id, "role": user_role}

        # Apply Vault security validation to text fields
        vault_security = get_vault_security(debug_mode=True)

        # Create a simple message with member data for validation
        member_message = f"Name: {data.get('name', '')}, Email: {data.get('email', '')}, Phone: {data.get('phone', '')}"
        sanitized_request, security_decisions = vault_security.validate_request(
            user_data, member_message, {"operation": "create_member"}
        )

        # Check if request was blocked by Vault
        if any(decision.get("action") == "block" for decision in security_decisions):
            error_msg = "Member creation blocked by security policy"
            print(f"🛡️ VAULT BLOCKED: {error_msg}")
            self.send_json_response(
                {
                    "success": False,
                    "detail": error_msg,
                    "security_decisions": security_decisions,
                },
                403,
            )
            return

        # Log security decisions
        if security_decisions:
            print(f"🛡️ VAULT DECISIONS: {security_decisions}")

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Generate member ID
            member_id = str(uuid.uuid4())
            print(f"🆔 Generated member ID: {member_id}")

            # Insert member
            now = datetime.now().isoformat()
            cursor.execute(
                """
                INSERT INTO members (id, name, phone, email, company, meetings_count, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
                (
                    member_id,
                    data.get("name"),
                    data.get("phone"),
                    data.get("email"),
                    data.get("company", ""),
                    data.get("meetings_count", 1),
                    now,
                ),
            )

            conn.commit()
            conn.close()

            print(f"✅ Member created: {member_id}")

            # Return member data
            member_response = {
                "success": True,
                "id": member_id,
                "name": data.get("name"),
                "phone": data.get("phone"),
                "email": data.get("email"),
                "company": data.get("company", ""),
                "meetings_count": data.get("meetings_count", 1),
                "created_at": now,
            }

            self.send_json_response(member_response)

        except Exception as e:
            print(f"❌ ERROR creating member: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)

    def handle_update_member(self, member_id, data):
        """Handle member update"""
        print(f"🎯 UPDATING MEMBER: {member_id}")
        print(f"📥 Data: {json.dumps(data, indent=2)}")

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Check if member exists
            cursor.execute("SELECT * FROM members WHERE id = ?", (member_id,))
            member = cursor.fetchone()

            if not member:
                error_msg = f"Member not found: {member_id}"
                print(f"❌ ERROR: {error_msg}")
                self.send_json_response({"success": False, "detail": error_msg}, 404)
                return

            # Update member
            update_fields = []
            update_values = []

            for field in ["name", "phone", "email", "company", "meetings_count"]:
                if field in data:
                    update_fields.append(f"{field} = ?")
                    update_values.append(data[field])

            if update_fields:
                update_values.append(datetime.now().isoformat())  # updated_at
                update_values.append(member_id)

                cursor.execute(
                    f"""
                    UPDATE members 
                    SET {", ".join(update_fields)}, updated_at = ?
                    WHERE id = ?
                """,
                    update_values,
                )

                conn.commit()
                print(f"✅ Member updated: {member_id}")

            conn.close()

            # Return updated member data
            updated_member = dict(member)
            updated_member.update(data)
            self.send_json_response({"success": True, **updated_member})

        except Exception as e:
            print(f"❌ ERROR updating member: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)

    def handle_list_members(self):
        """Handle member listing"""
        print(f"🎯 LISTING ALL MEMBERS")

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            cursor.execute("SELECT * FROM members ORDER BY created_at DESC")
            members = cursor.fetchall()

            conn.close()

            members_list = [dict(member) for member in members]
            print(f"📋 Found {len(members_list)} members")

            self.send_json_response(members_list)

        except Exception as e:
            print(f"❌ ERROR listing members: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)

    def handle_start_negotiation(self, data):
        """Handle negotiation start"""
        print(f"🎯 STARTING NEGOTIATION")
        print(f"📥 Data: {json.dumps(data, indent=2)}")

        meeting_id = data.get("meeting_id")
        if not meeting_id:
            error_msg = "Missing meeting_id"
            print(f"❌ ERROR: {error_msg}")
            self.send_json_response({"success": False, "reason": error_msg}, 400)
            return

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Check if meeting exists
            cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
            meeting = cursor.fetchone()

            if not meeting:
                error_msg = f"Meeting not found: {meeting_id}"
                print(f"❌ ERROR: {error_msg}")
                self.send_json_response({"success": False, "reason": error_msg}, 404)
                return

            # Check if negotiation already exists
            cursor.execute(
                """
                SELECT * FROM negotiations 
                WHERE meeting_id = ? AND status IN ('active', 'pending')
                ORDER BY created_at DESC LIMIT 1
            """,
                (meeting_id,),
            )
            existing_negotiation = cursor.fetchone()

            if existing_negotiation:
                error_msg = "Negotiation already in progress for this meeting"
                print(f"❌ ERROR: {error_msg}")
                self.send_json_response({"success": False, "reason": error_msg}, 400)
                return

            # Create negotiation
            negotiation_id = str(uuid.uuid4())
            now = datetime.now().isoformat()
            deadline = (datetime.now() + timedelta(hours=24)).isoformat()

            # Generate some default proposals
            proposed_times = [
                "2024-01-15T10:00:00",
                "2024-01-15T14:00:00",
                "2024-01-16T09:00:00",
            ]

            proposed_locations = ["Conference Room A", "Virtual Meeting", "Cafe Lounge"]

            cursor.execute(
                """
                INSERT INTO negotiations (
                    id, meeting_id, round_number, proposed_times, proposed_locations,
                    deadline, status, consensus_reached, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
                (
                    negotiation_id,
                    meeting_id,
                    1,
                    json.dumps(proposed_times),
                    json.dumps(proposed_locations),
                    deadline,
                    "active",
                    False,
                    now,
                    now,
                ),
            )

            conn.commit()
            conn.close()

            print(f"✅ Negotiation started: {negotiation_id}")
    
            #
            # ─────── SEND WHATSAPP NOTIFICATIONS ───────
            #

            print("\n📲 Starting WhatsApp notification process for negotiation...")
            notified_guests = []

            # Get invitees for this meeting to send WhatsApp messages
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute(
                "SELECT email FROM invitees WHERE meeting_id = ?", (meeting_id,)
            )
            invitees = cursor.fetchall()

            for invitee in invitees:
                email = invitee["email"]

                # Find member by email to get phone number
                cursor.execute("SELECT phone FROM members WHERE email = ?", (email,))
                member = cursor.fetchone()

                if member and member["phone"]:
                    phone_number = member["phone"]
                    print(f"📞 Found phone number for {email}: {phone_number}")

                    # Construct negotiation message
                    meeting_title = meeting["title"]
                    deadline_str = datetime.fromisoformat(deadline).strftime(
                        "%B %d, %Y at %I:%M %p"
                    )

                    message = (
                        f"🗳️ Negotiation has started for: '{meeting_title}'!\n\n"
                        f"Please share your preferences for the meeting time and location.\n"
                        f"Deadline: {deadline_str}\n\n"
                        f"We'll find the best time that works for everyone.\n\n"
                        f"Best,\nThe Benovolent Team"
                    )

                    # Send WhatsApp message
                    if send_whatsapp_message(phone_number, message):
                        notified_guests.append(email)
                else:
                    print(
                        f"🤷 No phone number found for {email}, skipping notification."
                    )

            conn.close()
            print(f"📣 Notified guests about negotiation: {notified_guests}")

            response = {
                "success": True,
                "negotiation_id": negotiation_id,
                "round_number": 1,
                "proposed_times": proposed_times,
                "proposed_locations": proposed_locations,
                "deadline": deadline,
                "notified_guests": notified_guests,
            }

            self.send_json_response(response)

        except Exception as e:
            print(f"❌ ERROR starting negotiation: {e}")
            self.send_json_response({"success": False, "reason": str(e)}, 500)

    def handle_get_negotiation_status(self, meeting_id):
        """Handle get negotiation status"""
        print(f"🎯 GETTING NEGOTIATION STATUS: {meeting_id}")

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Get latest negotiation for this meeting
            cursor.execute(
                """
                SELECT * FROM negotiations 
                WHERE meeting_id = ? 
                ORDER BY created_at DESC LIMIT 1
            """,
                (meeting_id,),
            )
            negotiation = cursor.fetchone()

            if not negotiation:
                print("📭 No negotiation found for this meeting")
                self.send_json_response({"negotiation": None})
                return

            # Get responses for this negotiation
            cursor.execute(
                """
                SELECT * FROM negotiation_responses 
                WHERE negotiation_id = ?
            """,
                (negotiation["id"],),
            )
            responses = cursor.fetchall()

            conn.close()

            negotiation_data = dict(negotiation)
            negotiation_data["proposed_times"] = json.loads(
                negotiation_data["proposed_times"] or "[]"
            )
            negotiation_data["proposed_locations"] = json.loads(
                negotiation_data["proposed_locations"] or "[]"
            )
            negotiation_data["responses"] = [dict(response) for response in responses]

            print(f"📋 Found negotiation: {negotiation['id']}")

            self.send_json_response({"negotiation": negotiation_data})

        except Exception as e:
            print(f"❌ ERROR getting negotiation status: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)

    def handle_get_meeting(self, meeting_id):
        """Handle get meeting"""
        print(f"🎯 GETTING MEETING: {meeting_id}")

        try:
            conn = get_db_connection()
            cursor = conn.cursor()

            # Get meeting
            cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
            meeting = cursor.fetchone()

            if not meeting:
                error_msg = f"Meeting not found: {meeting_id}"
                print(f"❌ ERROR: {error_msg}")
                self.send_json_response({"success": False, "detail": error_msg}, 404)
                return

            # Get invitees
            cursor.execute("SELECT * FROM invitees WHERE meeting_id = ?", (meeting_id,))
            invitees = cursor.fetchall()

            conn.close()

            meeting_data = dict(meeting)
            meeting_data["proposed_times"] = json.loads(
                meeting_data["proposed_times"] or "[]"
            )
            meeting_data["invitees"] = [dict(invitee) for invitee in invitees]

            print(f"📋 Found meeting: {meeting_id}")

            self.send_json_response({"success": True, "meeting": meeting_data})

        except Exception as e:
            print(f"❌ ERROR getting meeting: {e}")
            self.send_json_response({"success": False, "detail": str(e)}, 500)


def run_server():
    """Run simple backend server"""
    print("🚀 STARTING SIMPLE BACKEND SERVER")
    print("=" * 60)
    print("📡 Server running on: http://localhost:8000")
    print("🗄️ Database: benovolent_simple.db")
    print("🔧 Available endpoints:")
    print("  POST   /meetings                 - Create meeting")
    print("  POST   /members                  - Create member")
    print("  PUT    /members/{id}             - Update member")
    print("  GET    /members                  - List members")
    print("  GET    /meetings/{id}             - Get meeting")
    print("  POST   /negotiation/start         - Start negotiation")
    print("  GET    /negotiation/status/{id}   - Get negotiation status")
    print("=" * 60)
    print("🎯 READY FOR CREATE MEETING FLOW")
    print("📝 All requests and responses will be logged")
    print("\n⏰ Waiting for frontend requests...\n")

    # Initialize database
    init_database()

    # Start server
    server_address = ("localhost", 8000)
    httpd = HTTPServer(server_address, SimpleBackendHandler)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except Exception as e:
        print(f"\n💥 Server error: {e}")


if __name__ == "__main__":
    run_server()
