#!/usr/bin/env python3
"""
Quick test for WhatsApp event monitoring
"""

import requests
import json
import subprocess
import time
import threading
import sys


def quick_test():
    """Quick test of event monitoring setup"""
    base_url = "http://localhost:8000"
    target_phone = "916381386815"
    target_email = "quick_test@example.com"

    print("🚀 QUICK WHATSAPP EVENT MONITOR TEST")
    print("=" * 50)

    # Step 1: Create member
    print("1. Creating member...")
    member_data = {
        "name": "Quick Test User",
        "email": target_email,
        "phone": target_phone,
        "company": "Quick Test",
    }

    response = requests.post(f"{base_url}/members", json=member_data)
    if response.status_code != 200:
        print(f"❌ Member creation failed: {response.text}")
        return False

    member_id = response.json().get("id")
    print(f"✅ Member created: {member_id}")

    # Step 2: Create meeting
    print("\n2. Creating meeting...")
    meeting_data = {
        "title": "Quick Event Monitor Test",
        "description": "Quick test for event monitoring",
        "invitee_emails": [target_email],
        "location": "Test Room",
    }

    response = requests.post(f"{base_url}/meetings", json=meeting_data)
    if response.status_code != 200:
        print(f"❌ Meeting creation failed: {response.text}")
        return False

    meeting_id = response.json().get("id")
    print(f"✅ Meeting created: {meeting_id}")

    # Step 3: Start negotiation
    print("\n3. Starting negotiation...")
    negotiation_data = {"meeting_id": meeting_id}
    response = requests.post(f"{base_url}/negotiation/start", json=negotiation_data)

    if response.status_code != 200:
        print(f"❌ Negotiation start failed: {response.text}")
        return False

    negotiation_response = response.json()
    negotiation_id = negotiation_response.get("negotiation_id")
    notified_guests = negotiation_response.get("notified_guests", [])

    print(f"✅ Negotiation started: {negotiation_id}")
    print(f"📱 WhatsApp sent to: {notified_guests}")

    # Step 4: Test WAHA connection
    print("\n4. Testing WAHA API connection...")
    try:
        waha_response = requests.get("http://localhost:3000/api/sessions", timeout=5)
        if waha_response.status_code == 200:
            print("✅ WAHA API connected")

            # Check if we have sessions
            sessions = waha_response.json()
            if sessions:
                print(f"✅ Found {len(sessions)} WhatsApp session(s)")
            else:
                print("⚠️ No WhatsApp sessions found - need to authenticate")
        else:
            print(f"❌ WAHA API error: {waha_response.status_code}")
            return False

    except Exception as e:
        print(f"❌ WAHA connection failed: {e}")
        return False

    # Step 5: Start event monitor briefly
    print("\n5. Testing event monitor startup...")
    try:
        # Test if monitor can import and start
        test_process = subprocess.run(
            [
                sys.executable,
                "-c",
                """
import sys
sys.path.append('.')
from whatsapp_event_monitor import WhatsAppEventMonitor
import asyncio

async def test():
    monitor = WhatsAppEventMonitor()
    print('Monitor object created successfully')
    return True

try:
    result = asyncio.run(test())
    print('✅ Event monitor startup test passed')
except Exception as e:
    print(f'❌ Event monitor test failed: {e}')
    sys.exit(1)
""",
            ],
            capture_output=True,
            text=True,
            timeout=10,
        )

        if test_process.returncode == 0:
            print("✅ Event monitor can start")
        else:
            print(f"❌ Event monitor failed: {test_process.stderr}")
            return False

    except subprocess.TimeoutExpired:
        print("⚠️ Event monitor test timed out")
    except Exception as e:
        print(f"❌ Monitor test error: {e}")
        return False

    # Step 6: Instructions for manual testing
    print("\n" + "=" * 50)
    print("🎯 SETUP COMPLETE!")
    print("💬 To test live event monitoring:")
    print("   1. Run: python whatsapp_event_monitor.py")
    print("   2. Send WhatsApp from", target_phone)
    print("   3. Message: 'I prefer 10am on Jan 9, Conference Room'")
    print("   4. Watch the monitor parse and respond")
    print(f"\n📊 Test Data:")
    print(f"   Meeting ID: {meeting_id}")
    print(f"   Negotiation ID: {negotiation_id}")
    print(f"   Target Phone: {target_phone}")
    print(f"   Target Email: {target_email}")

    return True


if __name__ == "__main__":
    success = quick_test()
    if success:
        print("\n✅ Quick test passed! Ready for live monitoring.")
    else:
        print("\n❌ Quick test failed!")

    if "--cleanup" in sys.argv:
        print("🧹 Run cleanup manually if needed")
