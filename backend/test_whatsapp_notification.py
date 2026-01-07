#!/usr/bin/env python3
"""
Simple test to verify WhatsApp notification works when negotiation starts
"""

import requests
import json


def test_whatsapp_notification():
    """Test WhatsApp notification specifically"""
    base_url = "http://localhost:8000"

    print("📱 TESTING WHATSAPP NOTIFICATION")
    print("=" * 50)

    try:
        # Step 1: Create member with the phone number
        print("1. Creating member...")
        member_data = {
            "name": "WhatsApp Test User",
            "email": "whatsapp@test.com",
            "phone": "916381386815",
            "company": "Test",
        }

        response = requests.post(f"{base_url}/members", json=member_data)
        print(f"   Member creation: {response.status_code}")
        if response.status_code == 200:
            member_id = response.json().get("id")
            print(f"   Member ID: {member_id}")

        # Step 2: Create meeting
        print("\n2. Creating meeting...")
        meeting_data = {
            "title": "WhatsApp Test Meeting",
            "description": "Test for WhatsApp notifications",
            "invitee_emails": ["whatsapp@test.com"],
            "location": "Test Location",
        }

        response = requests.post(f"{base_url}/meetings", json=meeting_data)
        print(f"   Meeting creation: {response.status_code}")
        if response.status_code == 200:
            meeting_id = response.json().get("id")
            print(f"   Meeting ID: {meeting_id}")

            # Step 3: Start negotiation (this should send WhatsApp)
            print("\n3. Starting negotiation (should send WhatsApp)...")
            print("   📲 Expecting WhatsApp to be sent to 916381386815")

            negotiation_data = {"meeting_id": meeting_id}
            response = requests.post(
                f"{base_url}/negotiation/start", json=negotiation_data
            )
            print(f"   Negotiation start: {response.status_code}")

            if response.status_code == 200:
                negotiation_response = response.json()
                notified_guests = negotiation_response.get("notified_guests", [])
                print(f"   Notified guests: {notified_guests}")

                if "whatsapp@test.com" in notified_guests:
                    print("   ✅ WhatsApp notification sent successfully!")
                else:
                    print("   ❌ WhatsApp notification not sent")
                    print("   This might be because:")
                    print("   - WAHA API is not running on localhost:3000")
                    print("   - WhatsApp API key is invalid")
                    print("   - Phone number format issue")
            else:
                print(f"   ❌ Negotiation failed: {response.text}")

        print("\n" + "=" * 50)
        print("🎯 WhatsApp notification test completed!")

    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Cannot connect to backend server!")
        print("   Make sure: python simple_backend.py is running")

    except Exception as e:
        print(f"❌ ERROR: {e}")
        import traceback

        traceback.print_exc()


if __name__ == "__main__":
    test_whatsapp_notification()
