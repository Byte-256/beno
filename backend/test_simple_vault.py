#!/usr/bin/env python3
"""
🔧 Simple Vault Integration Test
==============================

Quick test to verify Vault integration works without body consumption issues.
"""

import json
import requests
import time

BACKEND_URL = "http://localhost:8000"


def test_simple_meeting():
    """Test simple meeting creation with Vault security"""
    print("🧪 Testing Vault Integration...")

    test_data = {
        "title": "Team Meeting with john@example.com",
        "description": "Discuss project progress, call 555-123-4567 for details",
        "location": "Conference Room A",
        "invitee_emails": ["alice@company.com", "bob@company.com"],
        "duration": 60,
    }

    headers = {
        "X-User-Id": "test_host_001",
        "X-User-Role": "host",
        "Content-Type": "application/json",
    }

    try:
        print(f"📤 Sending request to {BACKEND_URL}/meetings")
        print(f"👤 User: test_host_001 (host)")
        print(f"📄 Data: {json.dumps(test_data, indent=2)}")

        response = requests.post(
            f"{BACKEND_URL}/meetings", json=test_data, headers=headers, timeout=10
        )

        print(f"\n📡 Response Status: {response.status_code}")

        try:
            response_data = response.json()
            print(f"📄 Response Body: {json.dumps(response_data, indent=2)}")

            # Check for Vault security features
            if "security_decisions" in response_data:
                print(
                    f"\n🛡️ Security Decisions: {len(response_data['security_decisions'])}"
                )
                for decision in response_data["security_decisions"]:
                    print(
                        f"  - {decision['rule_id']}: {decision['action']} - {decision['reason']}"
                    )

            if "redactions" in response_data and response_data["redactions"]:
                print(f"\n🔒 PII Redactions: {response_data['redactions']}")

        except:
            print(f"📄 Raw Response: {response.text}")

    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to backend. Make sure it's running on port 8000")
    except Exception as e:
        print(f"❌ Error: {e}")


def test_guest_blocked():
    """Test that long guest message is blocked"""
    print("\n🚨 Testing Guest Role Blocking...")

    # Very long message that should be blocked for guests
    test_data = {
        "title": "G" * 1500,  # > 1000 chars, should block for guests
        "description": "This is way too long for guest users",
        "location": "Conference Room B",
        "invitee_emails": ["test@example.com"],
        "duration": 60,
    }

    headers = {
        "X-User-Id": "test_guest_001",
        "X-User-Role": "guest",
        "Content-Type": "application/json",
    }

    try:
        response = requests.post(
            f"{BACKEND_URL}/meetings", json=test_data, headers=headers, timeout=10
        )

        print(f"📡 Guest Test Status: {response.status_code}")

        if response.status_code == 403:
            print("✅ Guest long message correctly blocked by Vault security!")
            try:
                response_data = response.json()
                print(f"🛡️ Block Reason: {response_data.get('detail', 'Unknown')}")
            except:
                pass
        else:
            print("⚠️ Expected guest message to be blocked, but it was allowed")

    except Exception as e:
        print(f"❌ Guest test error: {e}")


def main():
    print("🛡️ Vault Security Integration Test")
    print("=" * 50)

    # Test 1: Normal host request
    test_simple_meeting()

    time.sleep(1)

    # Test 2: Guest blocking
    test_guest_blocked()

    print("\n" + "=" * 50)
    print("🎯 Test Complete!")
    print("\n📝 Look for in backend logs:")
    print("  🛡️ Security decisions")
    print("  🔒 PII redactions")
    print("  🚨 Blocked requests")


if __name__ == "__main__":
    main()
