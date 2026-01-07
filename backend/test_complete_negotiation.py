#!/usr/bin/env python3
"""
Complete Negotiation Workflow Test with WhatsApp Event Monitoring
Tests the entire negotiation flow including real-time WhatsApp reply monitoring
"""

import requests
import json
import subprocess
import time
import threading
import asyncio
import sys
from datetime import datetime, timedelta


class NegotiationWorkflowTest:
    def __init__(self, target_phone="916381386815"):
        self.base_url = "http://localhost:8000"
        self.waha_url = "http://localhost:3000"
        self.target_phone = target_phone
        self.target_email = f"test_{target_phone}@example.com"
        self.test_data = {}

    def check_services(self):
        """Check if required services are running"""
        print("🔍 Checking services...")

        # Check backend
        try:
            response = requests.get(f"{self.base_url}/members", timeout=5)
            if response.status_code == 200:
                print("✅ Backend server running")
            else:
                raise Exception("Backend server error")
        except:
            print("❌ Backend server not running!")
            print("   Start with: python simple_backend.py")
            return False

        # Check WAHA
        try:
            response = requests.get(f"{self.waha_url}/api/sessions", timeout=5)
            print("✅ WAHA API running")
        except:
            print("❌ WAHA API not running!")
            print("   Make sure WAHA is running on localhost:3000")
            return False

        return True

    def create_test_member(self):
        """Create test member with target phone"""
        print("\n1. Creating test member...")

        member_data = {
            "name": f"Test User {self.target_phone}",
            "email": self.target_email,
            "phone": self.target_phone,
            "company": "Test Company",
        }

        response = requests.post(f"{self.base_url}/members", json=member_data)

        if response.status_code == 200:
            self.test_data["member"] = response.json()
            print(f"   ✅ Member created: {self.test_data['member']['id']}")
            return True
        else:
            print(f"   ❌ Failed to create member: {response.text}")
            return False

    def create_test_meeting(self):
        """Create test meeting"""
        print("\n2. Creating test meeting...")

        meeting_data = {
            "title": "Event Monitored Negotiation Test",
            "description": "Test meeting with WhatsApp event monitoring",
            "invitee_emails": [self.target_email],
            "location": "Conference Room",
            "duration": 60,
            "proposed_times": [
                "2026-01-09T10:00:00",
                "2026-01-09T14:00:00",
                "2026-01-10T09:00:00",
            ],
        }

        response = requests.post(f"{self.base_url}/meetings", json=meeting_data)

        if response.status_code == 200:
            self.test_data["meeting"] = response.json()
            meeting_id = self.test_data["meeting"]["id"]
            print(f"   ✅ Meeting created: {meeting_id}")
            return True
        else:
            print(f"   ❌ Failed to create meeting: {response.text}")
            return False

    def start_negotiation(self):
        """Start negotiation and send initial WhatsApp"""
        print("\n3. Starting negotiation...")
        print("   📱 This should send WhatsApp notification")

        negotiation_data = {"meeting_id": self.test_data["meeting"]["id"]}
        response = requests.post(
            f"{self.base_url}/negotiation/start", json=negotiation_data
        )

        if response.status_code == 200:
            self.test_data["negotiation"] = response.json()
            negotiation_id = self.test_data["negotiation"]["negotiation_id"]
            print(f"   ✅ Negotiation started: {negotiation_id}")

            notified = self.test_data["negotiation"].get("notified_guests", [])
            if self.target_email in notified:
                print(f"   ✅ WhatsApp sent to {self.target_phone}")
            else:
                print(f"   ⚠️ WhatsApp may not have been sent")

            return True
        else:
            print(f"   ❌ Failed to start negotiation: {response.text}")
            return False

    def start_event_monitor(self):
        """Start the WhatsApp event monitor in background"""
        print("\n4. Starting WhatsApp Event Monitor...")

        # Start monitor in background thread
        def run_monitor():
            try:
                import subprocess

                result = subprocess.run(
                    [sys.executable, "whatsapp_event_monitor.py", self.target_phone],
                    capture_output=True,
                    text=True,
                    timeout=300,
                )  # 5 minute timeout

                print("Monitor output:", result.stdout)
                if result.stderr:
                    print("Monitor errors:", result.stderr)

            except subprocess.TimeoutExpired:
                print("⏰ Monitor timeout after 5 minutes")
            except Exception as e:
                print(f"❌ Monitor error: {e}")

        monitor_thread = threading.Thread(target=run_monitor)
        monitor_thread.daemon = True
        monitor_thread.start()

        # Give it time to start
        time.sleep(2)
        print("   ✅ Event monitor started (background)")
        return True

    def simulate_whatsapp_reply(self):
        """Simulate a WhatsApp reply via WAHA API"""
        print(f"\n5. Simulating WhatsApp reply from {self.target_phone}...")

        try:
            # Send a reply to our own number (this will trigger the monitor)
            reply_message = (
                "I prefer January 9th at 10am, Conference Room works great for me!"
            )

            waha_url = f"{self.waha_url}/api/sendText"
            headers = {
                "Content-Type": "application/json",
                "X-Api-Key": "4ed824a8ad8e493f83ea34f53f0b3be6",
            }

            # Send to the WhatsApp account that's monitoring
            # (This assumes the WAHA session can receive messages)
            payload = {
                "session": "default",
                "chatId": f"{self.target_phone}@c.us",
                "text": reply_message,
            }

            print(f"   💬 Sending reply: '{reply_message}'")
            response = requests.post(
                waha_url, headers=headers, json=payload, timeout=10
            )

            if response.status_code == 200:
                print("   ✅ Reply sent (should trigger event monitor)")
                return True
            else:
                print(f"   ⚠️ Reply may not have been processed: {response.status_code}")
                return False

        except Exception as e:
            print(f"   ❌ Error simulating reply: {e}")
            return False

    def manual_reply_instructions(self):
        """Provide instructions for manual WhatsApp reply"""
        print(f"\n💬 MANUAL REPLY NEEDED!")
        print("=" * 50)
        print(f"📱 Send a WhatsApp message from phone {self.target_phone}:")
        print(f"   'I prefer January 9th at 10am, Conference Room'")
        print(f"   OR")
        print(f"   'Morning time works, Virtual meeting please'")
        print(f"\n⏳ The event monitor is listening for your reply...")
        print(f"📊 It will:")
        print(f"   • Parse your time/location preferences")
        print(f"   • Update the negotiation response")
        print(f"   • Auto-finalize when consensus reached")
        print(f"   • Send confirmation back to you")
        print("=" * 50)

        # Wait for manual reply
        print("\n⏱️  Waiting for your WhatsApp reply (60 seconds)...")
        for i in range(60, 0, -5):
            print(f"   {i} seconds remaining...", end="\r")
            time.sleep(5)
        print("\n")

    def check_negotiation_status(self):
        """Check final negotiation status"""
        print("\n6. Checking negotiation status...")

        meeting_id = self.test_data["meeting"]["id"]
        response = requests.get(f"{self.base_url}/negotiation/status/{meeting_id}")

        if response.status_code == 200:
            negotiation = response.json().get("negotiation", {})

            print(f"   Status: {negotiation.get('status')}")
            print(f"   Consensus: {negotiation.get('consensus_reached')}")
            print(f"   Responses: {len(negotiation.get('responses', []))}")

            if negotiation.get("responses"):
                print("   Responses:")
                for resp in negotiation.get("responses", []):
                    user = resp.get("user_id", "Unknown")
                    time_prefs = json.loads(resp.get("time_preferences", "[]"))
                    location_prefs = json.loads(resp.get("location_preferences", "[]"))
                    print(f"     {user}:")
                    print(f"       Time: {time_prefs}")
                    print(f"       Location: {location_prefs}")

            return negotiation
        else:
            print(f"   ❌ Failed to get status: {response.text}")
            return None

    def check_final_meeting(self):
        """Check if meeting was finalized"""
        print("\n7. Checking final meeting status...")

        meeting_id = self.test_data["meeting"]["id"]
        response = requests.get(f"{self.base_url}/meetings/{meeting_id}")

        if response.status_code == 200:
            meeting = response.json().get("meeting", {})

            print(f"   Title: {meeting.get('title')}")
            print(f"   Status: {meeting.get('status')}")
            print(f"   Selected Time: {meeting.get('selected_time')}")
            print(f"   Location: {meeting.get('location')}")

            if meeting.get("status") == "CONFIRMED":
                print("   🎉 MEETING SUCCESSFULLY FINALIZED!")
                return True
            else:
                print("   ⏳ Meeting not yet finalized")
                return False
        else:
            print(f"   ❌ Failed to get meeting: {response.text}")
            return False

    def cleanup_test_data(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")

        try:
            import sqlite3

            conn = sqlite3.connect("benovolent_simple.db")
            cursor = conn.cursor()

            # Clean up in order to respect foreign keys
            cursor.execute(
                "DELETE FROM negotiation_responses WHERE user_id = ?",
                (self.target_email,),
            )
            cursor.execute("DELETE FROM negotiations WHERE id LIKE 'neg_%'")
            cursor.execute("DELETE FROM invitees WHERE email = ?", (self.target_email,))
            cursor.execute("DELETE FROM meetings WHERE id LIKE '0%'")
            cursor.execute(
                "DELETE FROM members WHERE email = ? OR phone = ?",
                (self.target_email, self.target_phone),
            )

            conn.commit()
            conn.close()
            print("   ✅ Test data cleaned up")

        except Exception as e:
            print(f"   ⚠️ Cleanup error: {e}")

    def run_complete_test(self):
        """Run the complete workflow test"""
        print("🚀 COMPLETE NEGOTIATION WORKFLOW TEST")
        print("=" * 60)
        print(f"📱 Target Phone: {self.target_phone}")
        print(f"📧 Target Email: {self.target_email}")
        print(f"📅 Target Finalization: January 9, 2026")
        print("=" * 60)

        try:
            # Check prerequisites
            if not self.check_services():
                return False

            # Setup test data
            if not all(
                [
                    self.create_test_member(),
                    self.create_test_meeting(),
                    self.start_negotiation(),
                ]
            ):
                return False

            # Start monitoring
            self.start_event_monitor()

            # Wait a bit for monitor to stabilize
            time.sleep(3)

            # Try to simulate reply, fall back to manual instructions
            if not self.simulate_whatsapp_reply():
                self.manual_reply_instructions()

            # Check status after reply processing
            time.sleep(5)  # Give time for processing
            negotiation = self.check_negotiation_status()

            # Check if meeting was finalized
            finalized = self.check_final_meeting()

            print("\n" + "=" * 60)
            if finalized:
                print("🎉 TEST COMPLETED SUCCESSFULLY!")
                print("✨ WhatsApp event monitoring worked!")
                print("📅 Meeting finalized for January 9, 2026")
            else:
                print("⏳ TEST COMPLETED (NOT FINALIZED)")
                print("💬 Manual reply may be needed")
                print("🔍 Check WhatsApp event monitor logs")

            print(f"📊 Meeting ID: {self.test_data['meeting']['id']}")
            print(
                f"🤝 Negotiation ID: {self.test_data['negotiation']['negotiation_id']}"
            )

            return True

        except KeyboardInterrupt:
            print("\n🛑 Test stopped by user")
            return False
        except Exception as e:
            print(f"\n❌ Test error: {e}")
            import traceback

            traceback.print_exc()
            return False
        finally:
            # Clean up if requested
            if "--cleanup" in sys.argv:
                self.cleanup_test_data()


def main():
    """Main entry point"""
    target_phone = sys.argv[1] if len(sys.argv) > 1 else "916381386815"

    test = NegotiationWorkflowTest(target_phone)
    success = test.run_complete_test()

    if success:
        print("\n✅ Test completed!")
        print("\n💡 To see real-time monitoring:")
        print("   python whatsapp_event_monitor.py")
        print("\n💡 To clean up test data:")
        print(f"   python {sys.argv[0]} {target_phone} --cleanup")
    else:
        print("\n❌ Test failed!")
        print("\n🔧 Make sure:")
        print("   1. Backend running: python simple_backend.py")
        print("   2. WAHA running on localhost:3000")
        print("   3. WhatsApp session authenticated")


if __name__ == "__main__":
    main()
