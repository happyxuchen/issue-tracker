import smtplib
from email.message import EmailMessage
from typing import Iterable

from flask import current_app


def _is_email_enabled() -> bool:
    return bool(current_app.config.get("MAIL_ENABLED"))


def _mail_recipients() -> list[str]:
    recipients = current_app.config.get("MAIL_DEFAULT_RECIPIENTS", "")
    if not recipients:
        return []
    return [r.strip() for r in recipients.split(",") if r.strip()]


def send_issue_created_email(
    *,
    issue_id: int,
    title: str,
    description: str,
    status: str,
    priority: str,
    creator_name: str,
    creator_email: str | None,
    assignee_name: str | None,
    assignee_email: str | None,
) -> None:
    """Best-effort email notification. Never raises to caller."""
    if not _is_email_enabled():
        return

    recipient_set = set(_mail_recipients())
    if creator_email:
        recipient_set.add(creator_email)
    if assignee_email:
        recipient_set.add(assignee_email)

    recipients = [r for r in recipient_set if r]
    if not recipients:
        current_app.logger.warning("MAIL_ENABLED is true but no recipients found.")
        return

    sender = current_app.config.get("MAIL_FROM")
    if not sender:
        current_app.logger.warning("MAIL_FROM is not configured, skip email.")
        return

    app_base_url = current_app.config.get("APP_BASE_URL", "").rstrip("/")
    issue_url = f"{app_base_url}/issues/{issue_id}" if app_base_url else f"Issue #{issue_id}"
    assignee_display = assignee_name or "Unassigned"
    description_display = description or "(empty)"

    subject = f"[Issue Tracker] New ticket #{issue_id}: {title}"
    body = (
        f"A new ticket was created.\n\n"
        f"Issue ID: {issue_id}\n"
        f"Title: {title}\n"
        f"Description: {description_display}\n"
        f"Status: {status}\n"
        f"Priority: {priority}\n"
        f"Creator: {creator_name}\n"
        f"Assignee: {assignee_display}\n"
        f"Link: {issue_url}\n"
    )

    try:
        _send_email(
            smtp_host=current_app.config.get("MAIL_HOST", "localhost"),
            smtp_port=int(current_app.config.get("MAIL_PORT", 587)),
            smtp_username=current_app.config.get("MAIL_USERNAME") or None,
            smtp_password=current_app.config.get("MAIL_PASSWORD") or None,
            smtp_use_tls=bool(current_app.config.get("MAIL_USE_TLS", True)),
            sender=sender,
            recipients=recipients,
            subject=subject,
            body=body,
        )
    except Exception:
        current_app.logger.exception("Failed to send issue-created notification email.")


def _send_email(
    *,
    smtp_host: str,
    smtp_port: int,
    smtp_username: str | None,
    smtp_password: str | None,
    smtp_use_tls: bool,
    sender: str,
    recipients: Iterable[str],
    subject: str,
    body: str,
) -> None:
    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = ", ".join(recipients)
    msg["Subject"] = subject
    msg.set_content(body)

    with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as smtp:
        if smtp_use_tls:
            smtp.starttls()
        if smtp_username and smtp_password:
            smtp.login(smtp_username, smtp_password)
        smtp.send_message(msg)
