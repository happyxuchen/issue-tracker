from flask import Blueprint, jsonify, request, session
from sqlalchemy import or_
from werkzeug.security import check_password_hash, generate_password_hash
from .extensions import db
from .models import Issue, IssueActivity, IssueComment, User
from .notifications import send_issue_created_email


main = Blueprint("main", __name__)

VALID_STATUS = frozenset({"todo", "in_progress", "review", "done"})
VALID_PRIORITY = {"low", "medium", "high"}
VALID_SORT_BY = {
    "created_at": Issue.created_at,
    "updated_at": Issue.updated_at,
    "title": Issue.title,
    "priority": Issue.priority,
    "status": Issue.status,
}

# Allowed status transitions (directed edges)
STATUS_TRANSITIONS = {
    "todo": {"in_progress"},
    "in_progress": {"review", "todo"},
    "review": {"done", "in_progress"},
    "done": {"todo"},
}


def _normalize_status(value):
    if value == "open":
        return "todo"
    return value


def _transition_allowed(old_status, new_status):
    old_s = _normalize_status(old_status)
    new_s = _normalize_status(new_status)
    if old_s not in VALID_STATUS or new_s not in VALID_STATUS:
        return False
    return new_s in STATUS_TRANSITIONS.get(old_s, frozenset())


def _parse_positive_int(value, default):
    try:
        parsed = int(value)
        if parsed <= 0:
            return default
        return parsed
    except (TypeError, ValueError):
        return default


def _session_user_id():
    uid = session.get("user_id")
    return int(uid) if uid is not None else None


def _require_login():
    uid = _session_user_id()
    if uid is None:
        return None
    user = db.session.get(User, uid)
    if not user:
        session.pop("user_id", None)
        return None
    return uid


def _require_login_user():
    uid = _require_login()
    if uid is None:
        return None, (jsonify({"error": "Unauthorized"}), 401)
    user = db.session.get(User, uid)
    if user is None:
        return None, (jsonify({"error": "Unauthorized"}), 401)
    return user, None


def _record_issue_activity(issue_id, user_id, action, details=None):
    activity = IssueActivity(
        issue_id=issue_id,
        user_id=user_id,
        action=action,
        details=details,
    )
    db.session.add(activity)


def _get_issue_accessible(issue_id, user):
    issue = db.session.get(Issue, issue_id)
    if not issue:
        return None
    if issue.user_id == user.id or issue.assignee_id == user.id:
        return issue
    return None


def _is_owner(issue, user):
    return issue.user_id == user.id


@main.route("/")
def home():
    return "Hello from Flask backend!"


@main.route("/api/hello")
def api_hello():
    return jsonify({"message": "Hello from Flask API!"})


@main.route("/api/me", methods=["GET"])
def me():
    user, error_response = _require_login_user()
    if error_response:
        return error_response
    return jsonify(
        {
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            }
        }
    )


@main.route("/api/users", methods=["GET"])
def list_users():
    user, error_response = _require_login_user()
    if error_response:
        return error_response
    users = User.query.order_by(User.username.asc()).all()
    return jsonify([{"id": u.id, "username": u.username} for u in users])


@main.route("/api/logout", methods=["POST"])
def logout():
    session.pop("user_id", None)
    return jsonify({"message": "Logged out"})


@main.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()

    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not username or not email or not password:
        return jsonify({"error": "Username, email, and password are required"}), 400

    existing_user = User.query.filter(
        (User.username == username) | (User.email == email)
    ).first()

    if existing_user:
        return jsonify({"error": "Username or email already exists"}), 400

    password_hash = generate_password_hash(password)

    new_user = User(
        username=username,
        email=email,
        password_hash=password_hash,
    )

    db.session.add(new_user)
    db.session.commit()

    session["user_id"] = new_user.id

    return jsonify(
        {
            "message": "User registered successfully",
            "user": {
                "id": new_user.id,
                "username": new_user.username,
                "email": new_user.email,
            },
        }
    ), 201


@main.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    if not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password"}), 401

    session["user_id"] = user.id

    return jsonify(
        {
            "message": "Login successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
        }
    ), 200


@main.route("/api/issues", methods=["GET"])
def get_issues():
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    page = _parse_positive_int(request.args.get("page"), 1)
    per_page = _parse_positive_int(request.args.get("per_page"), 10)
    per_page = min(per_page, 50)

    status = request.args.get("status")
    priority = request.args.get("priority")
    assignment = (request.args.get("assignment") or "all").lower()
    query_text = (request.args.get("q") or "").strip()
    sort_by_key = request.args.get("sort_by", "created_at")
    sort_order = request.args.get("sort_order", "desc")

    query = Issue.query.filter(
        or_(Issue.user_id == user.id, Issue.assignee_id == user.id)
    )

    if assignment == "created":
        query = query.filter(Issue.user_id == user.id)
    elif assignment == "assigned":
        query = query.filter(Issue.assignee_id == user.id)

    if status in VALID_STATUS or status == "open":
        if status == "open":
            query = query.filter(or_(Issue.status == "open", Issue.status == "todo"))
        else:
            query = query.filter(Issue.status == status)
    if priority in VALID_PRIORITY:
        query = query.filter(Issue.priority == priority)
    if query_text:
        like_pattern = f"%{query_text}%"
        query = query.filter(
            or_(Issue.title.ilike(like_pattern), Issue.description.ilike(like_pattern))
        )

    sort_column = VALID_SORT_BY.get(sort_by_key, Issue.created_at)
    if sort_order == "asc":
        query = query.order_by(sort_column.asc(), Issue.id.asc())
    else:
        query = query.order_by(sort_column.desc(), Issue.id.desc())

    paginated = query.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify(
        {
            "items": [issue.to_dict() for issue in paginated.items],
            "meta": {
                "page": paginated.page,
                "per_page": paginated.per_page,
                "total": paginated.total,
                "pages": paginated.pages,
                "has_next": paginated.has_next,
                "has_prev": paginated.has_prev,
            },
        }
    )


@main.route("/api/issues", methods=["POST"])
def create_issue():
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    data = request.get_json()

    title = data.get("title")
    description = data.get("description", "")
    status = data.get("status", "todo")
    priority = data.get("priority", "medium")
    assignee_id = data.get("assignee_id")

    if not title:
        return jsonify({"error": "Title is required"}), 400

    status = _normalize_status(status)
    if status not in VALID_STATUS:
        return jsonify({"error": "Invalid status"}), 400
    if priority not in VALID_PRIORITY:
        return jsonify({"error": "Invalid priority"}), 400

    assignee_id_val = None
    assignee_user = None
    if assignee_id is not None:
        try:
            assignee_id_val = int(assignee_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid assignee_id"}), 400
        assignee_user = db.session.get(User, assignee_id_val)
        if not assignee_user:
            return jsonify({"error": "Assignee not found"}), 404

    new_issue = Issue(
        title=title,
        description=description,
        status=status,
        priority=priority,
        user_id=user.id,
        assignee_id=assignee_id_val,
    )

    db.session.add(new_issue)
    db.session.flush()
    _record_issue_activity(new_issue.id, user.id, "created", "Issue created")
    db.session.commit()

    # Best-effort notification. Failures are logged and do not affect API response.
    send_issue_created_email(
        issue_id=new_issue.id,
        title=new_issue.title,
        description=new_issue.description or "",
        status=new_issue.status,
        priority=new_issue.priority,
        creator_name=user.username,
        creator_email=user.email,
        assignee_name=assignee_user.username if assignee_user else None,
        assignee_email=assignee_user.email if assignee_user else None,
    )

    return jsonify(new_issue.to_dict()), 201


@main.route("/api/issues/<int:issue_id>", methods=["PUT"])
def update_issue(issue_id):
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    issue = _get_issue_accessible(issue_id, user)
    if issue is None:
        return jsonify({"error": "Issue not found"}), 404

    owner = _is_owner(issue, user)
    data = request.get_json() or {}

    if not owner:
        for field in ("title", "description", "priority", "assignee_id"):
            if field not in data:
                continue
            incoming = data[field]
            current = getattr(issue, field)
            if incoming != current:
                return jsonify(
                    {"error": "Only the creator can change title, description, priority, or assignee"}
                ), 403

    old_values = {
        "title": issue.title,
        "description": issue.description,
        "status": issue.status,
        "priority": issue.priority,
        "assignee_id": issue.assignee_id,
    }

    next_title = data.get("title", issue.title)
    next_description = data.get("description", issue.description)
    next_priority = data.get("priority", issue.priority)
    next_status = data.get("status", issue.status)
    next_assignee_id = data.get("assignee_id", issue.assignee_id)

    if "assignee_id" in data and data["assignee_id"] is None:
        next_assignee_id = None
    elif "assignee_id" in data and data["assignee_id"] is not None:
        try:
            next_assignee_id = int(data["assignee_id"])
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid assignee_id"}), 400
        if not db.session.get(User, next_assignee_id):
            return jsonify({"error": "Assignee not found"}), 404

    next_status = _normalize_status(next_status)
    if next_priority not in VALID_PRIORITY:
        return jsonify({"error": "Invalid priority"}), 400

    if next_status not in VALID_STATUS:
        return jsonify({"error": "Invalid status"}), 400

    if next_status != _normalize_status(issue.status):
        if not _transition_allowed(issue.status, next_status):
            return jsonify({"error": "Invalid status transition"}), 400

    issue.title = next_title
    issue.description = next_description
    issue.priority = next_priority
    issue.status = next_status
    if owner:
        issue.assignee_id = next_assignee_id

    changed_fields = []
    for field_name, old_value in old_values.items():
        new_value = getattr(issue, field_name)
        if old_value != new_value:
            changed_fields.append(f"{field_name}: {old_value} -> {new_value}")

    if changed_fields:
        _record_issue_activity(
            issue.id,
            user.id,
            "updated",
            "; ".join(changed_fields),
        )

    db.session.commit()

    return jsonify(issue.to_dict())


@main.route("/api/issues/<int:issue_id>", methods=["DELETE"])
def delete_issue(issue_id):
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    issue = _get_issue_accessible(issue_id, user)
    if issue is None:
        return jsonify({"error": "Issue not found"}), 404
    if not _is_owner(issue, user):
        return jsonify({"error": "Only the creator can delete an issue"}), 403

    db.session.delete(issue)
    db.session.commit()

    return jsonify({"message": "Issue deleted successfully"})


@main.route("/api/issues/<int:issue_id>/comments", methods=["GET"])
def get_issue_comments(issue_id):
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    issue = _get_issue_accessible(issue_id, user)
    if issue is None:
        return jsonify({"error": "Issue not found"}), 404

    comments = (
        IssueComment.query.filter_by(issue_id=issue.id)
        .order_by(IssueComment.created_at.desc())
        .all()
    )
    return jsonify([comment.to_dict() for comment in comments])


@main.route("/api/issues/<int:issue_id>/comments", methods=["POST"])
def create_issue_comment(issue_id):
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    issue = _get_issue_accessible(issue_id, user)
    if issue is None:
        return jsonify({"error": "Issue not found"}), 404

    data = request.get_json() or {}
    content = (data.get("content") or "").strip()
    if not content:
        return jsonify({"error": "Comment content is required"}), 400

    comment = IssueComment(
        issue_id=issue.id,
        user_id=user.id,
        content=content,
    )
    db.session.add(comment)
    _record_issue_activity(issue.id, user.id, "commented", content[:200])
    db.session.commit()
    return jsonify(comment.to_dict()), 201


@main.route("/api/issues/<int:issue_id>/activities", methods=["GET"])
def get_issue_activities(issue_id):
    user, error_response = _require_login_user()
    if error_response:
        return error_response

    issue = _get_issue_accessible(issue_id, user)
    if issue is None:
        return jsonify({"error": "Issue not found"}), 404

    activities = (
        IssueActivity.query.filter_by(issue_id=issue.id)
        .order_by(IssueActivity.created_at.desc())
        .all()
    )
    return jsonify([activity.to_dict() for activity in activities])
