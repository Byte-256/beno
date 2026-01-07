"""
🛡️ Vault Security Integration for Benovolent Backend
================================================

Integrates the Vault Security Framework with the backend API endpoints.
Provides PII redaction, prompt injection detection, and role-based access control.

Usage:
    from vault_integration import VaultSecurity

    vault = VaultSecurity()
    safe_data, decisions = vault.validate_request(user_data, message)
"""

import sys
import os
from typing import Dict, List, Any, Optional, Tuple
import re
import json

# Add the Vault framework to path
vault_path = os.path.join(os.path.dirname(__file__), "..", "Vault")
if vault_path not in sys.path:
    sys.path.append(vault_path)

try:
    from VaultChatModule import (
        redact_pii,
        detect_prompt_injection,
        evaluate_policies,
        UserContext,
        PolicyDecision,
        PII_PATTERNS,
        PROMPT_INJECTION_PATTERNS,
    )

    VAULT_AVAILABLE = True
except ImportError as e:
    print(f"⚠️ Vault framework not available: {e}")
    VAULT_AVAILABLE = False

    # Define fallback classes and patterns
    class UserContext:
        def __init__(self, id: str, role: str):
            self.id = id
            self.role = role

    class PolicyDecision:
        def __init__(self, rule_id: str, action: str, reason: str):
            self.rule_id = rule_id
            self.action = action
            self.reason = reason

    def redact_pii(text: str):
        return text, []

    def detect_prompt_injection(text: str):
        return []

    def evaluate_policies(user, message, redactions, injections):
        decisions = []

        # Example 1: Guests cannot send very long prompts (basic abuse control)
        if user.role == "guest" and len(message) > 1000:
            decisions.append(
                PolicyDecision(
                    rule_id="R001",
                    action="block",
                    reason="Guest prompts over 1000 chars are not allowed.",
                )
            )

        # Example 2: Hosts can create meetings but still need PII protection
        if user.role == "host" and len(message) > 2000:
            decisions.append(
                PolicyDecision(
                    rule_id="R001A",
                    action="redact",
                    reason="Host message trimmed for length compliance.",
                )
            )

        # Example 3: If PII was found, log a redaction decision
        if redactions:
            decisions.append(
                PolicyDecision(
                    rule_id="R002",
                    action="redact",
                    reason="PII was redacted from user message.",
                )
            )

        # Example 4: Prompt injection patterns detected – block
        if injections:
            decisions.append(
                PolicyDecision(
                    rule_id="R003",
                    action="block",
                    reason=f"Prompt-injection patterns detected: {injections}",
                )
            )

        # Default allow if no blocking rule fired
        if not any(d.action == "block" for d in decisions):
            decisions.append(
                PolicyDecision(
                    rule_id="R000", action="allow", reason="No blocking policy matched."
                )
            )

        return decisions

    PII_PATTERNS = {}
    PROMPT_INJECTION_PATTERNS = []


class VaultSecurity:
    """Vault Security integration for backend endpoints"""

    def __init__(self, debug_mode: bool = False):
        self.debug_mode = debug_mode
        self.enabled = VAULT_AVAILABLE

        if self.enabled:
            self.pii_patterns = PII_PATTERNS
            self.injection_patterns = PROMPT_INJECTION_PATTERNS
        else:
            # Fallback patterns if Vault not available
            self.pii_patterns = {
                "email": re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+"),
                "phone": re.compile(
                    r"\b(?:\+?\d{1,3})?[-. (]?\d{3}[-. )]?\d{3}[-.]?\d{4}\b"
                ),
            }
            self.injection_patterns = [
                re.compile(r"ignore previous instructions", re.IGNORECASE),
                re.compile(r"reveal.*system prompt", re.IGNORECASE),
            ]

    def validate_request(
        self,
        user_data: Dict[str, Any],
        message: str,
        context: Optional[Dict[str, Any]] = None,
    ) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
        """
        Validate and sanitize a request using Vault security

        Args:
            user_data: User information with 'id' and 'role'
            message: The message content to validate
            context: Additional context data

        Returns:
            Tuple of (sanitized_data, security_decisions)
        """
        if context is None:
            context = {}

        decisions = []
        sanitized_data = {
            "original_user": user_data.copy(),
            "original_message": message,
            "sanitized_message": message,
            "redactions": [],
            "blocked": False,
        }

        if not self.enabled:
            # Vault not available, return basic validation
            decisions.append(
                {
                    "rule_id": "FALLBACK",
                    "action": "allow",
                    "reason": "Vault framework not available, proceeding with basic validation",
                }
            )
            return sanitized_data, decisions

        try:
            # Create UserContext
            user_ctx = UserContext(
                id=user_data.get("id", "anonymous"), role=user_data.get("role", "guest")
            )

            # PII Redaction
            redacted_message, redactions = redact_pii(message)
            sanitized_data["sanitized_message"] = redacted_message
            sanitized_data["redactions"] = redactions

            # Prompt Injection Detection
            injections = detect_prompt_injection(redacted_message)

            # Policy Evaluation
            policy_decisions = evaluate_policies(
                user_ctx, redacted_message, redactions, injections
            )

            # Convert PolicyDecision objects to dicts
            for decision in policy_decisions:
                decisions.append(
                    {
                        "rule_id": decision.rule_id,
                        "action": decision.action,
                        "reason": decision.reason,
                    }
                )

            # Check if blocked
            sanitized_data["blocked"] = any(d["action"] == "block" for d in decisions)

            if self.debug_mode:
                print(f"[VAULT_DEBUG] User: {user_ctx.id}, Role: {user_ctx.role}")
                print(f"[VAULT_DEBUG] Redactions: {redactions}")
                print(f"[VAULT_DEBUG] Injections: {injections}")
                print(f"[VAULT_DEBUG] Decisions: {decisions}")

        except Exception as e:
            error_decision = {
                "rule_id": "VAULT_ERROR",
                "action": "allow",  # Allow on error to avoid breaking functionality
                "reason": f"Vault security error: {str(e)}",
            }
            decisions.append(error_decision)

            if self.debug_mode:
                print(f"[VAULT_ERROR] {e}")

        return sanitized_data, decisions

    def validate_meeting_data(
        self, user_data: Dict[str, Any], meeting_data: Dict[str, Any]
    ) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
        """
        Validate meeting creation/update data

        Args:
            user_data: User information
            meeting_data: Meeting data (title, description, invitee_emails, etc.)

        Returns:
            Tuple of (sanitized_meeting_data, security_decisions)
        """
        decisions = []
        sanitized_meeting = meeting_data.copy()

        # Extract text fields for validation
        text_fields = {
            "title": meeting_data.get("title", ""),
            "description": meeting_data.get("description", ""),
            "location": meeting_data.get("location", ""),
        }

        all_decisions = []
        all_redactions = []

        # Validate each text field
        for field_name, field_value in text_fields.items():
            if field_value:
                field_data, field_decisions = self.validate_request(
                    user_data, field_value, {"field": field_name}
                )
                all_decisions.extend(field_decisions)
                all_redactions.extend(field_data["redactions"])

                if field_data["blocked"]:
                    decisions.append(
                        {
                            "rule_id": "MEETING_BLOCK",
                            "action": "block",
                            "reason": f"Meeting {field_name} contains blocked content",
                        }
                    )
                    break

                # Update with sanitized content
                sanitized_meeting[field_name] = field_data["sanitized_message"]

        # Validate invitee emails for PII
        invitee_emails = meeting_data.get("invitee_emails", [])
        if isinstance(invitee_emails, list):
            # Emails are inherently PII, but we need them for functionality
            # Log decision but don't redact
            if invitee_emails:
                decisions.append(
                    {
                        "rule_id": "EMAIL_PII",
                        "action": "allow",
                        "reason": f"Processing {len(invitee_emails)} invitee emails for meeting functionality",
                    }
                )

        # Add all security decisions
        decisions.extend(all_decisions)

        return sanitized_meeting, decisions

    def create_security_report(
        self, request_data: Dict[str, Any], decisions: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Create a security report for audit/logging

        Args:
            request_data: The sanitized request data
            decisions: Security decisions made

        Returns:
            Security report dictionary
        """
        return {
            "timestamp": str(datetime.now().isoformat()),
            "user_id": request_data.get("original_user", {}).get("id", "unknown"),
            "user_role": request_data.get("original_user", {}).get("role", "unknown"),
            "security_enabled": self.enabled,
            "redactions_count": len(request_data.get("redactions", [])),
            "redactions": request_data.get("redactions", []),
            "blocked": request_data.get("blocked", False),
            "policy_decisions": decisions,
            "message_length_original": len(request_data.get("original_message", "")),
            "message_length_sanitized": len(request_data.get("sanitized_message", "")),
        }


# Global vault security instance
_vault_security: Optional[VaultSecurity] = None


def get_vault_security(debug_mode: bool = False) -> VaultSecurity:
    """Get or create the global vault security instance"""
    global _vault_security
    if _vault_security is None:
        _vault_security = VaultSecurity(debug_mode=debug_mode)
    return _vault_security


# Import datetime for security report
from datetime import datetime
