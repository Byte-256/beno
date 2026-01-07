#!/usr/bin/env python3
"""
Startup script for Benovolent Simple Backend
"""

import os
import sys
import subprocess


def main():
    print("🚀 Starting Benovolent Simple Backend")
    print("=" * 50)

    # Check if we're in the right directory
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(backend_dir)

    print(f"📁 Working directory: {backend_dir}")

    # Check if simple_backend.py exists
    if not os.path.exists("simple_backend.py"):
        print("❌ simple_backend.py not found!")
        return 1

    print("✅ Found simple_backend.py")
    print("🔧 Starting backend server...")
    print("📍 Server will run on: http://localhost:8000")
    print("\n💡 To test create meeting flow:")
    print("   1. Open frontend: http://localhost:5174")
    print("   2. Fill out meeting form")
    print("   3. Click 'Create Meeting & Start Negotiation'")
    print("   4. Watch logs here for detailed debugging")
    print("\n⏰ Starting server...\n")

    try:
        # Start the backend server
        subprocess.run([sys.executable, "simple_backend.py"], cwd=backend_dir)
    except KeyboardInterrupt:
        print("\n🛑 Backend stopped by user")
        return 0
    except Exception as e:
        print(f"\n💥 Backend error: {e}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
