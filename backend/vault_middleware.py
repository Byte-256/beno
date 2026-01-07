"""
🛡️ Vault Security Middleware for Benovolent Backend
===============================================

Middleware that applies Vault security to all HTTP requests.
Provides automatic PII redaction, prompt injection detection, and audit logging.
"""

import json
import logging
from typing import Dict, Any, Optional, Callable, List
from http.server import BaseHTTPRequestHandler
from datetime import datetime
from vault_integration import get_vault_security

logger = logging.getLogger(__name__)


class VaultSecurityMiddleware:
    """Middleware that adds Vault security to HTTP request handling"""

    def __init__(self, debug_mode: bool = False):
        self.vault_security = get_vault_security(debug_mode=debug_mode)
        self.debug_mode = debug_mode

    def process_request(
        self, handler: BaseHTTPRequestHandler, data: Dict[str, Any], endpoint_path: str
    ) -> tuple[Dict[str, Any], bool]:
        """
        Process incoming request through Vault security

        Args:
            handler: HTTP request handler
            data: Request data (JSON)
            endpoint_path: API endpoint path

        Returns:
            Tuple of (sanitized_data, should_continue)
            - sanitized_data: Request data after security processing
            - should_continue: False if request should be blocked
        """

        # Extract user context from headers
        user_id = self._get_header(handler, "X-User-Id", "anonymous")
        user_role = self._get_header(handler, "X-User-Role", "guest")
        user_data = {"id": user_id, "role": user_role}

        # Create request context for logging
        request_context = {
            "endpoint": endpoint_path,
            "method": getattr(handler, "command", "UNKNOWN"),
            "user_agent": self._get_header(handler, "User-Agent", "Unknown"),
            "timestamp": datetime.now().isoformat(),
        }

        if self.debug_mode:
            logger.info(
                f"🛡️ VAULT MIDDLEWARE: Processing {request_context['method']} {endpoint_path}"
            )
            logger.info(f"👤 User: {user_id} (Role: {user_role})")

        # Skip security for certain endpoints (health checks, etc.)
        if self._should_skip_security(endpoint_path):
            if self.debug_mode:
                logger.info("⏭️  Skipping security for endpoint")
            return data, True

        try:
            # Apply different security rules based on endpoint
            if endpoint_path == "/meetings":
                return self._handle_meeting_security(user_data, data, request_context)
            elif endpoint_path == "/members":
                return self._handle_member_security(user_data, data, request_context)
            else:
                return self._handle_general_security(user_data, data, request_context)

        except Exception as e:
            logger.error(f"🛡️ VAULT MIDDLEWARE ERROR: {e}")
            # Allow request to continue if security processing fails
            return data, True

    def _get_header(
        self, handler: BaseHTTPRequestHandler, header_name: str, default: str
    ) -> str:
        """Get header value from request handler"""
        try:
            headers = getattr(handler, "headers", {})
            return headers.get(header_name, default)
        except:
            return default

    def _should_skip_security(self, endpoint_path: str) -> bool:
        """Check if security should be skipped for this endpoint"""
        skip_endpoints = ["/health", "/status", "/ping"]
        return endpoint_path in skip_endpoints

    def _handle_meeting_security(
        self,
        user_data: Dict[str, Any],
        data: Dict[str, Any],
        request_context: Dict[str, Any],
    ) -> tuple[Dict[str, Any], bool]:
        """Handle security for meeting endpoints"""

        sanitized_data, security_decisions = self.vault_security.validate_meeting_data(
            user_data, data
        )

        # Check if blocked
        if any(decision.get("action") == "block" for decision in security_decisions):
            self._log_blocked_request(request_context, user_data, security_decisions)
            return sanitized_data, False

        # Log security decisions
        if security_decisions:
            self._log_security_decisions(request_context, user_data, security_decisions)

        return sanitized_data, True

    def _handle_member_security(
        self,
        user_data: Dict[str, Any],
        data: Dict[str, Any],
        request_context: Dict[str, Any],
    ) -> tuple[Dict[str, Any], bool]:
        """Handle security for member endpoints"""

        # Create message from member data
        member_message = (
            f"Name: {data.get('name', '')}, "
            f"Email: {data.get('email', '')}, "
            f"Phone: {data.get('phone', '')}, "
            f"Company: {data.get('company', '')}"
        )

        sanitized_request, security_decisions = self.vault_security.validate_request(
            user_data, member_message, {"operation": "member_management"}
        )

        # Check if blocked
        if any(decision.get("action") == "block" for decision in security_decisions):
            self._log_blocked_request(request_context, user_data, security_decisions)
            return data, False

        # Log security decisions
        if security_decisions:
            self._log_security_decisions(request_context, user_data, security_decisions)

        return data, True

    def _handle_general_security(
        self,
        user_data: Dict[str, Any],
        data: Dict[str, Any],
        request_context: Dict[str, Any],
    ) -> tuple[Dict[str, Any], bool]:
        """Handle security for general endpoints"""

        # Convert data to string for analysis
        message = json.dumps(data) if data else ""

        sanitized_request, security_decisions = self.vault_security.validate_request(
            user_data, message, {"operation": "general"}
        )

        # Check if blocked
        if any(decision.get("action") == "block" for decision in security_decisions):
            self._log_blocked_request(request_context, user_data, security_decisions)
            return data, False

        # Log security decisions
        if security_decisions:
            self._log_security_decisions(request_context, user_data, security_decisions)

        return data, True

    def _log_blocked_request(
        self,
        request_context: Dict[str, Any],
        user_data: Dict[str, Any],
        security_decisions: List[Dict[str, Any]],
    ):
        """Log blocked request for audit purposes"""
        log_entry = {
            "event": "REQUEST_BLOCKED",
            "timestamp": datetime.now().isoformat(),
            "request": request_context,
            "user": user_data,
            "security_decisions": security_decisions,
            "reason": "Request blocked by Vault security policy",
        }

        logger.warning(f"🚨 VAULT BLOCKED: {json.dumps(log_entry, indent=2)}")

    def _log_security_decisions(
        self,
        request_context: Dict[str, Any],
        user_data: Dict[str, Any],
        security_decisions: List[Dict[str, Any]],
    ):
        """Log security decisions for audit purposes"""
        redactions = [d for d in security_decisions if d.get("action") == "redact"]
        blocks = [d for d in security_decisions if d.get("action") == "block"]

        log_entry = {
            "event": "SECURITY_PROCESSING",
            "timestamp": datetime.now().isoformat(),
            "request": request_context,
            "user": user_data,
            "summary": {
                "total_decisions": len(security_decisions),
                "redactions": len(redactions),
                "blocks": len(blocks),
            },
            "security_decisions": security_decisions,
        }

        logger.info(f"🛡️ VAULT SECURITY: {json.dumps(log_entry, indent=2)}")

    def create_security_response(
        self,
        success: bool,
        message: str,
        security_decisions: Optional[List[Dict[str, Any]]] = None,
        redactions: Optional[List[str]] = None,
        status_code: int = 200,
    ) -> Dict[str, Any]:
        """Create standardized security response"""
        response = {
            "success": success,
            "message": message,
            "security_enabled": self.vault_security.enabled,
            "timestamp": datetime.now().isoformat(),
        }

        if security_decisions:
            response["security_decisions"] = security_decisions

        if redactions:
            response["redactions"] = redactions

        return response


def add_vault_middleware_to_handler(handler_class, debug_mode: bool = False):
    """Decorator to add Vault middleware to request handler class"""

    # Store original methods
    original_do_post = getattr(handler_class, "do_POST", None)

    # Initialize middleware
    middleware = VaultSecurityMiddleware(debug_mode=debug_mode)

    def vaulted_do_post(self):
        """POST method with Vault security"""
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

        # Apply Vault security
        sanitized_data, should_continue = middleware.process_request(
            self, data, self.path
        )

        if not should_continue:
            # Send blocked response
            response = middleware.create_security_response(
                success=False,
                message="Request blocked by security policy",
                status_code=403,
            )
            self.send_json_response(response, 403)
            return

        # Store sanitized data and call original method
        self._vault_sanitized_data = sanitized_data

        if original_do_post:
            # Modify the body to use sanitized data
            sanitized_body = json.dumps(sanitized_data).encode("utf-8")

            # Create a mock file-like object with sanitized data
            from io import BytesIO

            sanitized_data_stream = BytesIO(sanitized_body)
            sanitized_data_stream.seek(0)

            # Temporarily replace rfile
            original_rfile = self.rfile
            self.rfile = sanitized_data_stream

            try:
                original_do_post(self)
            finally:
                # Restore original rfile
                self.rfile = original_rfile

    # Replace method
    if original_do_post:
        handler_class.do_POST = vaulted_do_post

    return handler_class
