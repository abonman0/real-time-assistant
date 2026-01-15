# db/database.py

from __future__ import annotations

import pymysql
from contextlib import contextmanager
from typing import Generator, Optional
import threading

from config import MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE


class DatabaseConnection:
    """
    MySQL database connection manager with connection pooling.
    Uses thread-local storage for connection per thread.
    """

    _local = threading.local()

    @staticmethod
    def get_connection() -> Optional[pymysql.Connection]:
        """Get or create a thread-local database connection."""
        if not hasattr(DatabaseConnection._local, "connection") or DatabaseConnection._local.connection is None:
            try:
                DatabaseConnection._local.connection = pymysql.connect(
                    host=MYSQL_HOST,
                    port=MYSQL_PORT,
                    user=MYSQL_USER,
                    password=MYSQL_PASSWORD,
                    database=MYSQL_DATABASE,
                    charset="utf8mb4",
                    cursorclass=pymysql.cursors.DictCursor,
                    autocommit=False,
                )
            except Exception as e:
                print(f"[DB] Warning: Could not connect to MySQL database: {e}")
                print(f"[DB] Continuing without database (messages will not be persisted)")
                DatabaseConnection._local.connection = None
        return DatabaseConnection._local.connection

    @staticmethod
    @contextmanager
    def get_cursor() -> Generator[Optional[pymysql.cursors.DictCursor], None, None]:
        """
        Context manager for database cursor.
        Automatically commits on success, rolls back on exception.
        Returns None if database connection is not available.
        """
        conn = DatabaseConnection.get_connection()
        if conn is None:
            yield None
            return
        
        cursor = conn.cursor()
        try:
            yield cursor
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.close()

    @staticmethod
    def close_connection():
        """Close the thread-local connection."""
        if hasattr(DatabaseConnection._local, "connection") and DatabaseConnection._local.connection is not None:
            DatabaseConnection._local.connection.close()
            DatabaseConnection._local.connection = None

