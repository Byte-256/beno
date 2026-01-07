#!/usr/bin/env python3
"""
WhatsApp Event Monitor for Negotiation Workflow
Monitors WhatsApp replies via WAHA websockets and auto-finalizes meetings
"""

import asyncio
import websockets
import json
import requests
import sqlite3
import threading
import time
from datetime import datetime
from typing import Dict, List, Optional
import re


class WhatsAppEventMonitor:
    def __init__(self, waha_url="localhost:3000", backend_url="localhost:8000"):
        self.waha_url = waha_url
        self.backend_url = backend_url
        self.monitoring_active = False
        self.negotiation_contexts = {}  # Store active negotiations
        self.websocket = None

    async def start_monitoring(self, target_phone="916381386815"):
        """Start monitoring WhatsApp messages for target phone"""
        uri = f"ws://{self.waha_url}/ws"
        print(f"🔌 Connecting to WAHA websocket: {uri}")

        try:
            self.websocket = await websockets.connect(uri)
            print("✅ Connected to WAHA websocket")

            # Subscribe to message events
            subscribe_message = {
                "event": "subscribe",
                "type": "message",
                "session": "default",
            }
            await self.websocket.send(json.dumps(subscribe_message))
            print("📨 Subscribed to message events")

            self.monitoring_active = True

            # Start monitoring loop
            await self.monitor_messages(target_phone)

        except Exception as e:
            print(f"❌ WebSocket connection failed: {e}")
            print("   Make sure WAHA is running on localhost:3000")

    async def monitor_messages(self, target_phone):
        """Monitor incoming messages from target phone"""
        target_chat_id = f"{target_phone}@c.us"

        while self.monitoring_active and self.websocket:
            try:
                message = await self.websocket.recv()
                event_data = json.loads(message)

                # Filter messages from our target
                if self.is_target_message(event_data, target_chat_id):
                    await self.process_negotiation_reply(event_data)

            except websockets.exceptions.ConnectionClosed:
                print("🔌 WebSocket connection closed")
                break
            except Exception as e:
                print(f"❌ Error processing message: {e}")

    def is_target_message(self, event_data, target_chat_id):
        """Check if message is from our target phone"""
        if event_data.get("event") == "message":
            payload = event_data.get("payload", {})
            from_field = payload.get("from", "")

            # Check if message is from target and not from us
            if from_field == target_chat_id and not payload.get("fromMe", False):
                print(f"📩 Message received from {target_chat_id}")
                return True
        return False

    async def process_negotiation_reply(self, event_data):
        """Process WhatsApp reply for negotiation"""
        payload = event_data.get("payload", {})
        message_body = payload.get("body", "")
        from_phone = payload.get("from", "").replace("@c.us", "")

        print(f"💬 Processing reply from {from_phone}: '{message_body}'")

        # Extract negotiation preferences
        preferences = self.parse_preferences(message_body)
        print(f"🎯 Extracted preferences: {preferences}")

        # Find active negotiation for this user
        negotiation = self.find_user_negotiation(from_phone)
        if negotiation:
            await self.update_negotiation_response(negotiation, from_phone, preferences)
        else:
            print(f"⚠️ No active negotiation found for {from_phone}")

    def parse_preferences(self, message: str) -> Dict:
        """Parse time and location preferences from message"""
        preferences = {
            "time_preferences": [],
            "location_preferences": [],
            "raw_message": message,
        }

        # Time patterns
        time_patterns = [
            r"(\d{1,2})(:\d{2})?\s*(am|pm)",  # 10:00am, 10am, 10:00 pm
            r"(\d{4}-\d{2}-\d{2})",  # 2026-01-09
            r"(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}",  # Jan 9
        ]

        # Location patterns
        location_keywords = [
            "conference",
            "room",
            "virtual",
            "online",
            "zoom",
            "meet",
            "cafe",
            "office",
        ]

        message_lower = message.lower()

        # Extract time preferences
        for pattern in time_patterns:
            matches = re.findall(pattern, message_lower, re.IGNORECASE)
            for match in matches:
                if isinstance(match, tuple):
                    time_str = " ".join(str(m) for m in match if m)
                else:
                    time_str = match

                preferences["time_preferences"].append(time_str.strip())

        # Extract location preferences
        for keyword in location_keywords:
            if keyword in message_lower:
                preferences["location_preferences"].append(keyword.title())

        # Simple keyword matching for common responses
        if any(word in message_lower for word in ["morning", "am"]):
            preferences["time_preferences"].append("Morning")
        if any(word in message_lower for word in ["afternoon", "pm"]):
            preferences["time_preferences"].append("Afternoon")

        return preferences

    def find_user_negotiation(self, phone: str) -> Optional[Dict]:
        """Find active negotiation for user by phone"""
        try:
            conn = sqlite3.connect("benovolent_simple.db")
            cursor = conn.cursor()

            # Find user by phone
            cursor.execute("SELECT email FROM members WHERE phone = ?", (phone,))
            member = cursor.fetchone()

            if member:
                email = member[0]

                # Find active negotiations for this user's meetings
                cursor.execute(
                    """
                    SELECT n.*, m.title, m.invitee_emails
                    FROM negotiations n
                    JOIN meetings m ON n.meeting_id = m.id
                    JOIN invitees i ON m.id = i.meeting_id
                    WHERE i.email = ? AND n.status = 'active'
                    ORDER BY n.created_at DESC LIMIT 1
                """,
                    (email,),
                )

                negotiation = cursor.fetchone()
                conn.close()

                if negotiation:
                    return {
                        "id": negotiation[0],
                        "meeting_id": negotiation[1],
                        "round_number": negotiation[2],
                        "proposed_times": json.loads(negotiation[3] or "[]"),
                        "proposed_locations": json.loads(negotiation[4] or "[]"),
                        "deadline": negotiation[5],
                        "meeting_title": negotiation[9],
                    }

            conn.close()
            return None

        except Exception as e:
            print(f"❌ Error finding negotiation: {e}")
            return None

    async def update_negotiation_response(
        self, negotiation: Dict, phone: str, preferences: Dict
    ):
        """Update negotiation with user's preferences"""
        try:
            # Get user email from phone
            conn = sqlite3.connect("benovolent_simple.db")
            cursor = conn.cursor()
            cursor.execute("SELECT email FROM members WHERE phone = ?", (phone,))
            member = cursor.fetchone()

            if not member:
                print(f"❌ No member found for phone {phone}")
                return

            user_email = member[0]
            negotiation_id = negotiation["id"]

            # Check if response already exists
            cursor.execute(
                "SELECT id FROM negotiation_responses WHERE negotiation_id = ? AND user_id = ?",
                (negotiation_id, user_email),
            )
            existing_response = cursor.fetchone()

            if existing_response:
                # Update existing response
                cursor.execute(
                    """
                    UPDATE negotiation_responses 
                    SET time_preferences = ?, location_preferences = ?, additional_notes = ?, submitted_at = ?
                    WHERE negotiation_id = ? AND user_id = ?
                """,
                    (
                        json.dumps(preferences["time_preferences"]),
                        json.dumps(preferences["location_preferences"]),
                        preferences["raw_message"],
                        datetime.now().isoformat(),
                        negotiation_id,
                        user_email,
                    ),
                )
                print(f"📝 Updated existing response for {user_email}")
            else:
                # Create new response
                response_id = f"resp_{int(time.time())}_{len(user_email)}"
                cursor.execute(
                    """
                    INSERT INTO negotiation_responses (
                        id, negotiation_id, user_id, time_preferences, location_preferences, additional_notes, submitted_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                    (
                        response_id,
                        negotiation_id,
                        user_email,
                        json.dumps(preferences["time_preferences"]),
                        json.dumps(preferences["location_preferences"]),
                        preferences["raw_message"],
                        datetime.now().isoformat(),
                    ),
                )
                print(f"➕ Created new response for {user_email}")

            conn.commit()

            # Check if all invitees have responded
            meeting_id = negotiation["meeting_id"]
            cursor.execute(
                """
                SELECT COUNT(*) as total_invitees 
                FROM invitees WHERE meeting_id = ?
            """,
                (meeting_id,),
            )
            total_invitees = cursor.fetchone()[0]

            cursor.execute(
                """
                SELECT COUNT(*) as total_responses 
                FROM negotiation_responses nr
                JOIN invitees i ON nr.user_id = i.email
                WHERE nr.negotiation_id = ? AND i.meeting_id = ?
            """,
                (negotiation_id, meeting_id),
            )
            total_responses = cursor.fetchone()[0]

            print(f"📊 Progress: {total_responses}/{total_invitees} responses received")

            # If all have responded, try to finalize
            if total_responses >= total_invitees:
                print("🎉 All invitees responded! Attempting to finalize...")
                await self.finalize_negotiation(negotiation_id, meeting_id)
            else:
                # Send confirmation message
                await self.send_confirmation_message(phone, preferences)

            conn.close()

        except Exception as e:
            print(f"❌ Error updating negotiation response: {e}")

    async def send_confirmation_message(self, phone: str, preferences: Dict):
        """Send confirmation message to user"""
        try:
            # Send confirmation via WAHA
            waha_url = f"http://{self.waha_url}/api/sendText"
            headers = {
                "Content-Type": "application/json",
                "X-Api-Key": "4ed824a8ad8e493f83ea34f53f0b3be6",
            }

            chat_id = f"{phone}@c.us"

            confirmation_msg = (
                f"✅ Thanks for your response!\n\n"
                f"Time preferences: {', '.join(preferences['time_preferences']) or 'None'}\n"
                f"Location preferences: {', '.join(preferences['location_preferences']) or 'None'}\n\n"
                f"We'll finalize the meeting once everyone responds."
            )

            payload = {
                "session": "default",
                "chatId": chat_id,
                "text": confirmation_msg,
            }

            response = requests.post(
                waha_url, headers=headers, json=payload, timeout=10
            )
            if response.status_code == 200:
                print(f"✅ Confirmation sent to {phone}")
            else:
                print(f"❌ Failed to send confirmation: {response.status_code}")

        except Exception as e:
            print(f"❌ Error sending confirmation: {e}")

    async def finalize_negotiation(self, negotiation_id: str, meeting_id: str):
        """Finalize negotiation and meeting"""
        try:
            conn = sqlite3.connect("benovolent_simple.db")
            cursor = conn.cursor()

            # Get all responses
            cursor.execute(
                """
                SELECT user_id, time_preferences, location_preferences
                FROM negotiation_responses
                WHERE negotiation_id = ?
            """,
                (negotiation_id,),
            )

            responses = cursor.fetchall()

            # Find most common time preference
            time_votes = {}
            location_votes = {}

            for user_id, time_prefs, location_prefs in responses:
                time_list = json.loads(time_prefs or "[]")
                location_list = json.loads(location_prefs or "[]")

                for time_pref in time_list:
                    time_votes[time_pref] = time_votes.get(time_pref, 0) + 1
                for location_pref in location_list:
                    location_votes[location_pref] = (
                        location_votes.get(location_pref, 0) + 1
                    )

            # Select most popular options
            best_time = (
                max(time_votes.items(), key=lambda x: x[1])[0]
                if time_votes
                else "2026-01-09T10:00:00"
            )
            best_location = (
                max(location_votes.items(), key=lambda x: x[1])[0]
                if location_votes
                else "Conference Room"
            )

            # Update negotiation
            cursor.execute(
                """
                UPDATE negotiations 
                SET status = 'completed', consensus_reached = 1, updated_at = ?
                WHERE id = ?
            """,
                (datetime.now().isoformat(), negotiation_id),
            )

            # Update meeting
            cursor.execute(
                """
                UPDATE meetings 
                SET status = 'CONFIRMED', selected_time = ?, location = ?, updated_at = ?
                WHERE id = ?
            """,
                (best_time, best_location, datetime.now().isoformat(), meeting_id),
            )

            conn.commit()
            conn.close()

            print(f"🎉 Negotiation finalized!")
            print(f"📅 Time: {best_time}")
            print(f"📍 Location: {best_location}")

            # Notify all participants
            await self.notify_finalization(meeting_id, best_time, best_location)

        except Exception as e:
            print(f"❌ Error finalizing negotiation: {e}")

    async def notify_finalization(
        self, meeting_id: str, final_time: str, final_location: str
    ):
        """Notify all participants about finalization"""
        try:
            conn = sqlite3.connect("benovolent_simple.db")
            cursor = conn.cursor()

            # Get meeting details and invitees
            cursor.execute(
                """
                SELECT m.title, i.email
                FROM meetings m
                JOIN invitees i ON m.id = i.meeting_id
                WHERE m.id = ?
            """,
                (meeting_id,),
            )

            results = cursor.fetchall()

            for meeting_title, email in results:
                # Get phone number
                cursor.execute("SELECT phone FROM members WHERE email = ?", (email,))
                member = cursor.fetchone()

                if member and member[0]:
                    phone = member[0]

                    # Send finalization message
                    waha_url = f"http://{self.waha_url}/api/sendText"
                    headers = {
                        "Content-Type": "application/json",
                        "X-Api-Key": "4ed824a8ad8e493f83ea34f53f0b3be6",
                    }

                    chat_id = f"{phone}@c.us"

                    final_msg = (
                        f"🎉 Meeting Confirmed!\n\n"
                        f"Meeting: {meeting_title}\n"
                        f"Time: {final_time}\n"
                        f"Location: {final_location}\n\n"
                        f"See you there! 📅"
                    )

                    payload = {
                        "session": "default",
                        "chatId": chat_id,
                        "text": final_msg,
                    }

                    response = requests.post(
                        waha_url, headers=headers, json=payload, timeout=10
                    )
                    if response.status_code == 200:
                        print(f"✅ Finalization sent to {phone}")
                    else:
                        print(
                            f"❌ Failed to send finalization to {phone}: {response.status_code}"
                        )

            conn.close()

        except Exception as e:
            print(f"❌ Error notifying participants: {e}")

    def stop_monitoring(self):
        """Stop monitoring messages"""
        self.monitoring_active = False
        if self.websocket:
            asyncio.create_task(self.websocket.close())
        print("🛑 Monitoring stopped")


async def run_monitor(target_phone="916381386815"):
    """Run the WhatsApp event monitor"""
    monitor = WhatsAppEventMonitor()

    try:
        print("🚀 Starting WhatsApp Event Monitor")
        print("=" * 50)
        print(f"📱 Monitoring messages from: {target_phone}")
        print("⏳ Waiting for negotiation replies...")
        print("💬 Send a message like:")
        print("   'I prefer 10am on January 9, Conference Room A'")
        print("   'Morning time works, Virtual meeting please'")
        print("=" * 50)

        await monitor.start_monitoring(target_phone)

    except KeyboardInterrupt:
        print("\n🛑 Monitor stopped by user")
        monitor.stop_monitoring()
    except Exception as e:
        print(f"❌ Monitor error: {e}")


if __name__ == "__main__":
    import sys

    target_phone = sys.argv[1] if len(sys.argv) > 1 else "916381386815"
    asyncio.run(run_monitor(target_phone))
