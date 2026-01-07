"""
Database module for Benovolent backend
Handles SQLite database connections with optional encryption
"""

import sqlite3
import os
import logging
from typing import Optional
from contextlib import contextmanager

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Database manager for backend application"""

    def __init__(self):
        self.db_path = None
        self.encryption_key = None
        self._initialize_config()

    def _initialize_config(self):
        """Initialize database configuration from environment"""
        # Set database path from environment
        db_path = os.getenv("DB_PATH", "benovolent_simple.db")

        # Ensure db_path is a string
        if not isinstance(db_path, str):
            db_path = "benovolent_simple.db"

        self.db_path = db_path

        # Set encryption key (for future use with encrypted SQLite)
        self.encryption_key = os.getenv("DB_ENCRYPTION_KEY")

        logger.info(f"Database configured with path: {self.db_path}")

    @contextmanager
    def get_connection(self):
        """Get database connection with proper row factory"""
        conn = None
        try:
            # Ensure db_path is not None
            db_path = self.db_path or "benovolent_simple.db"
            conn = sqlite3.connect(db_path)
            conn.row_factory = sqlite3.Row
            yield conn
        except Exception as e:
            if conn:
                conn.rollback()
            logger.error(f"Database connection error: {e}")
            raise
        finally:
            if conn:
                conn.close()

    def init_database(self):
        """Initialize database tables"""
        try:
            with self.get_connection() as conn:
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
                logger.info("Database initialized successfully")

        except Exception as e:
            logger.error(f"Failed to initialize database: {e}")
            raise

    def backup_database(self, backup_path: Optional[str] = None):
        """Create a backup of the database"""
        if not backup_path:
            # Generate backup path with timestamp
            import datetime

            timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = f"{self.db_path}.backup_{timestamp}"

        try:
            # Connect to both databases
            source_db_path = self.db_path or "benovolent_simple.db"
            source = sqlite3.connect(source_db_path)
            dest = sqlite3.connect(backup_path)

            # Backup
            source.backup(dest)

            source.close()
            dest.close()

            logger.info(f"Database backed up to: {backup_path}")
            return backup_path

        except Exception as e:
            logger.error(f"Failed to backup database: {e}")
            raise

    def get_database_info(self) -> dict:
        """Get database information"""
        try:
            with self.get_connection() as conn:
                cursor = conn.cursor()

                # Get table counts
                info = {"database_path": self.db_path, "tables": {}}

                tables = [
                    "users",
                    "meetings",
                    "invitees",
                    "members",
                    "negotiations",
                    "negotiation_responses",
                ]

                for table in tables:
                    cursor.execute(f"SELECT COUNT(*) FROM {table}")
                    count = cursor.fetchone()[0]
                    info["tables"][table] = count

                # Get database size
                db_path = self.db_path or "benovolent_simple.db"
                db_size = os.path.getsize(db_path)
                info["database_size_bytes"] = db_size
                info["database_size_mb"] = round(db_size / (1024 * 1024), 2)

                return info

        except Exception as e:
            logger.error(f"Failed to get database info: {e}")
            return {"error": str(e)}


# Global database manager instance
_db_manager: Optional[DatabaseManager] = None


def get_database_manager() -> DatabaseManager:
    """Get or create the global database manager instance"""
    global _db_manager
    if _db_manager is None:
        _db_manager = DatabaseManager()
    return _db_manager
