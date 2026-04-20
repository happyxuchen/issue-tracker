from app.models import IssueActivity


def register_and_login(client, username="tester", email="tester@example.com"):
    response = client.post(
        "/api/register",
        json={
            "username": username,
            "email": email,
            "password": "123456",
        },
    )
    assert response.status_code == 201


def create_issue(client, title="Issue title", description="Issue desc", priority="high"):
    return client.post(
        "/api/issues",
        json={
            "title": title,
            "description": description,
            "priority": priority,
            "status": "todo",
        },
    )


def test_auth_required_for_issue_list(client):
    response = client.get("/api/issues")
    assert response.status_code == 401


def test_create_and_list_issues_with_pagination_filters(client):
    register_and_login(client)

    create_issue(client, title="Alpha", priority="low")
    create_issue(client, title="Beta", priority="medium")
    create_issue(client, title="Gamma", priority="high")

    response = client.get(
        "/api/issues?page=1&per_page=2&priority=high&q=Gam&sort_by=created_at&sort_order=desc"
    )
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["meta"]["page"] == 1
    assert payload["meta"]["per_page"] == 2
    assert payload["meta"]["total"] == 1
    assert payload["items"][0]["title"] == "Gamma"


def test_issue_comment_and_activity_log(client, app):
    register_and_login(client)
    created = create_issue(client, title="Track comments")
    issue_id = created.get_json()["id"]

    comment_response = client.post(
        f"/api/issues/{issue_id}/comments",
        json={"content": "first comment"},
    )
    assert comment_response.status_code == 201

    comments_response = client.get(f"/api/issues/{issue_id}/comments")
    assert comments_response.status_code == 200
    comments = comments_response.get_json()
    assert len(comments) == 1
    assert comments[0]["content"] == "first comment"

    activities_response = client.get(f"/api/issues/{issue_id}/activities")
    assert activities_response.status_code == 200
    activities = activities_response.get_json()
    assert any(activity["action"] == "created" for activity in activities)
    assert any(activity["action"] == "commented" for activity in activities)

    with app.app_context():
        assert IssueActivity.query.count() >= 2


def test_assignee_sees_assigned_issue_and_cannot_delete(client):
    register_and_login(client, username="alice", email="alice@example.com")
    client.post("/api/logout")
    register_and_login(client, username="bob", email="bob@example.com")
    bob_id = client.get("/api/me").get_json()["user"]["id"]
    client.post("/api/logout")

    client.post(
        "/api/login",
        json={"email": "alice@example.com", "password": "123456"},
    )

    created = client.post(
        "/api/issues",
        json={"title": "Shared", "description": "", "priority": "medium", "assignee_id": bob_id},
    )
    assert created.status_code == 201
    issue_id = created.get_json()["id"]

    client.post("/api/logout")
    assert (
        client.post(
            "/api/login",
            json={"email": "bob@example.com", "password": "123456"},
        ).status_code
        == 200
    )

    listed = client.get("/api/issues?assignment=assigned")
    assert listed.status_code == 200
    items = listed.get_json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == issue_id

    forbidden = client.delete(f"/api/issues/{issue_id}")
    assert forbidden.status_code == 403
