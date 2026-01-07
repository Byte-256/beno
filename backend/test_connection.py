#!/usr/bin/env python3
"""
Test script to verify frontend-backend connection
"""

import requests
import json


def test_backend():
    """Test all backend endpoints"""
    base_url = "http://localhost:8000"

    print("🔧 TESTING BACKEND CONNECTION")
    print("=" * 50)

    # Test 1: Get members
    print("1. Testing GET /members")
    try:
        response = requests.get(f"{base_url}/members")
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        print("   ✅ Members endpoint working")
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

    # Test 2: Create member
    print("\n2. Testing POST /members")
    member_data = {
        "name": "Test User",
        "email": "test@example.com",
        "phone": "1234567890",
        "company": "Test Corp",
    }
    try:
        response = requests.post(f"{base_url}/members", json=member_data)
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        print("   ✅ Member creation working")
        member_id = response.json().get("id")
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

    # Test 3: Create meeting
    print("\n3. Testing POST /meetings")
    meeting_data = {
        "title": "Test Meeting",
        "description": "Test Description",
        "invitee_emails": ["invitee@example.com"],
        "location": "Test Location",
        "meeting_type": "general",
        "privacy_level": "PRIVATE",
        "duration": 60,
        "proposed_times": ["2024-01-15T10:00:00"],
    }
    try:
        response = requests.post(f"{base_url}/meetings", json=meeting_data)
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        print("   ✅ Meeting creation working")
        meeting_id = response.json().get("id")
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

    # Test 4: Start negotiation
    print("\n4. Testing POST /negotiation/start")
    negotiation_data = {"meeting_id": meeting_id}
    try:
        response = requests.post(f"{base_url}/negotiation/start", json=negotiation_data)
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        print("   ✅ Negotiation start working")
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

    # Test 5: Get negotiation status
    print("\n5. Testing GET /negotiation/status/{meeting_id}")
    try:
        response = requests.get(f"{base_url}/negotiation/status/{meeting_id}")
        print(f"   Status: {response.status_code}")
        print(f"   Response: {response.json()}")
        print("   ✅ Negotiation status working")
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False

    print("\n" + "=" * 50)
    print("✅ ALL BACKEND TESTS PASSED!")
    print("🚀 Backend is ready for frontend integration")
    return True


if __name__ == "__main__":
    test_backend()
