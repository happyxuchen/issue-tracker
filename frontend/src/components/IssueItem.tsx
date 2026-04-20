import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { labelForStatus, NEXT_STATUSES } from "../constants/issueWorkflow";
import { Issue, IssueActivity, IssueComment, UserOption } from "../types/issue";

type IssueItemProps = {
  issue: Issue;
  currentUserId: number;
  users: UserOption[];
  handleDelete: (id: number) => void;
  onStatusChange: (issue: Issue, nextStatus: string) => void;
  fetchIssues: () => Promise<void>;
  onSessionExpired?: () => void;
};

function statusBadgeStyle(status: string): { color: string; bg: string } {
  const map: Record<string, { color: string; bg: string }> = {
    todo: { color: "#1565c0", bg: "#e3f2fd" },
    open: { color: "#1565c0", bg: "#e3f2fd" },
    in_progress: { color: "#ef6c00", bg: "#fff3e0" },
    review: { color: "#6a1b9a", bg: "#f3e5f5" },
    done: { color: "#2e7d32", bg: "#e8f5e9" },
  };
  return map[status] ?? { color: "#555", bg: "#f5f5f5" };
}

function IssueItem({
  issue,
  currentUserId,
  users,
  handleDelete,
  onStatusChange,
  fetchIssues,
  onSessionExpired,
}: IssueItemProps) {
  const isOwner = issue.user_id === currentUserId;
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(issue.title);
  const [editedDescription, setEditedDescription] = useState(issue.description);
  const [editedPriority, setEditedPriority] = useState(issue.priority);
  const [editedAssigneeId, setEditedAssigneeId] = useState(
    issue.assignee_id != null ? String(issue.assignee_id) : ""
  );
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [activities, setActivities] = useState<IssueActivity[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");

  useEffect(() => {
    setEditedTitle(issue.title);
    setEditedDescription(issue.description);
    setEditedPriority(issue.priority);
    setEditedAssigneeId(issue.assignee_id != null ? String(issue.assignee_id) : "");
  }, [issue.title, issue.description, issue.priority, issue.assignee_id, issue.id]);

  const { color: statusColor, bg: statusBg } = statusBadgeStyle(issue.status);

  const priorityColor =
    issue.priority === "high"
      ? "#c62828"
      : issue.priority === "medium"
        ? "#ef6c00"
        : "#1565c0";

  const nextStatuses = NEXT_STATUSES[issue.status] ?? [];

  const handleSave = () => {
    if (!editedTitle.trim()) {
      alert("Title is required");
      return;
    }

    const body: Record<string, unknown> = {
      title: editedTitle,
      description: editedDescription,
      status: issue.status,
      priority: editedPriority,
      assignee_id: editedAssigneeId === "" ? null : Number(editedAssigneeId),
    };

    apiFetch(`/api/issues/${issue.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        if (res.status === 401) {
          onSessionExpired?.();
          return;
        }
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          alert(typeof errBody.error === "string" ? errBody.error : "Failed to save.");
          return;
        }
        await res.json();
        setIsEditing(false);
        fetchIssues();
      });
  };

  const handleCancel = () => {
    setEditedTitle(issue.title);
    setEditedDescription(issue.description);
    setEditedPriority(issue.priority);
    setEditedAssigneeId(issue.assignee_id != null ? String(issue.assignee_id) : "");
    setIsEditing(false);
  };

  const fetchDetails = () => {
    setLoadingDetails(true);
    Promise.all([
      apiFetch(`/api/issues/${issue.id}/comments`),
      apiFetch(`/api/issues/${issue.id}/activities`),
    ])
      .then(async ([commentRes, activityRes]) => {
        if (commentRes.status === 401 || activityRes.status === 401) {
          onSessionExpired?.();
          return;
        }

        const commentData = commentRes.ok ? await commentRes.json() : [];
        const activityData = activityRes.ok ? await activityRes.json() : [];
        setComments(Array.isArray(commentData) ? commentData : []);
        setActivities(Array.isArray(activityData) ? activityData : []);
      })
      .finally(() => setLoadingDetails(false));
  };

  const handleToggleDetails = () => {
    const next = !detailsOpen;
    setDetailsOpen(next);
    if (next) {
      fetchDetails();
    }
  };

  const handleAddComment = () => {
    const content = commentDraft.trim();
    if (!content) return;

    apiFetch(`/api/issues/${issue.id}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content }),
    })
      .then(async (res) => {
        if (res.status === 401) {
          onSessionExpired?.();
          return false;
        }
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          alert(typeof errBody.error === "string" ? errBody.error : "Failed to post comment.");
          return false;
        }
        return true;
      })
      .then((ok) => {
        if (!ok) return;
        setCommentDraft("");
        fetchDetails();
      });
  };

  const formatTime = (value?: string | null) => {
    if (!value) return "-";
    return new Date(value).toLocaleString();
  };

  return (
    <li
      style={{
        listStyle: "none",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "16px",
        marginBottom: "16px",
        backgroundColor: "#fff",
      }}
    >
      {isEditing && isOwner ? (
        <div>
          <input
            type="text"
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
            }}
          />

          <textarea
            value={editedDescription}
            onChange={(e) => setEditedDescription(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              minHeight: "100px",
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
            }}
          />

          <select
            value={editedPriority}
            onChange={(e) => setEditedPriority(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
            }}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <label
            htmlFor={`assignee-${issue.id}`}
            style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
          >
            Assignee
          </label>
          <select
            id={`assignee-${issue.id}`}
            value={editedAssigneeId}
            onChange={(e) => setEditedAssigneeId(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              marginBottom: "12px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
            }}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.username}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSave}
            style={{
              marginRight: "8px",
              padding: "8px 12px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
            }}
          >
            Save
          </button>

          <button
            type="button"
            onClick={handleCancel}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "12px",
            }}
          >
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: "0 0 8px 0" }}>{issue.title}</h3>

              <p style={{ margin: "0 0 12px 0", color: "#555" }}>
                {issue.description || "No description provided."}
              </p>

              <p style={{ margin: "0 0 6px 0", fontSize: "14px" }}>
                Priority:{" "}
                <span style={{ color: priorityColor, fontWeight: 600 }}>
                  {issue.priority.toUpperCase()}
                </span>
              </p>
              <p style={{ margin: "0 0 12px 0", fontSize: "14px", color: "#555" }}>
                Assignee:{" "}
                {issue.assignee_name ?? (issue.assignee_id == null ? "—" : `#${issue.assignee_id}`)}
              </p>
            </div>

            <span
              style={{
                padding: "6px 10px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: 600,
                color: statusColor,
                backgroundColor: statusBg,
                whiteSpace: "nowrap",
              }}
            >
              {labelForStatus(issue.status).toUpperCase()}
            </span>
          </div>

          {nextStatuses.length > 0 ? (
            <div style={{ marginTop: "10px" }}>
              <span style={{ fontSize: "13px", color: "#666", marginRight: "8px" }}>Move to:</span>
              {nextStatuses.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusChange(issue, st)}
                  style={{
                    marginRight: "6px",
                    marginBottom: "6px",
                    padding: "6px 10px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    backgroundColor: "#f9fafb",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  {labelForStatus(st)}
                </button>
              ))}
            </div>
          ) : null}

          <div style={{ marginTop: "12px" }}>
            {isOwner ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                style={{
                  marginRight: "8px",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Edit
              </button>
            ) : null}

            {isOwner ? (
              <button
                type="button"
                onClick={() => handleDelete(issue.id)}
                style={{
                  marginRight: "8px",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleToggleDetails}
              style={{
                marginLeft: "8px",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
              }}
            >
              {detailsOpen ? "Hide Details" : "Comments & Activity"}
            </button>
          </div>

          {detailsOpen ? (
            <div
              style={{
                marginTop: "16px",
                borderTop: "1px solid #e5e7eb",
                paddingTop: "12px",
              }}
            >
              <p style={{ fontSize: "13px", color: "#666", margin: "0 0 10px 0" }}>
                Created: {formatTime(issue.created_at)} | Updated: {formatTime(issue.updated_at)}
              </p>
              <div style={{ marginBottom: "12px" }}>
                <h4 style={{ margin: "0 0 8px 0" }}>Add Comment</h4>
                <textarea
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write your comment..."
                  style={{
                    display: "block",
                    width: "100%",
                    minHeight: "72px",
                    marginBottom: "8px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #ccc",
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddComment}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  Post Comment
                </button>
              </div>

              {loadingDetails ? (
                <p style={{ color: "#666", margin: "8px 0" }}>Loading details...</p>
              ) : (
                <>
                  <div style={{ marginBottom: "12px" }}>
                    <h4 style={{ margin: "0 0 8px 0" }}>Comments</h4>
                    {comments.length === 0 ? (
                      <p style={{ margin: 0, color: "#666" }}>No comments yet.</p>
                    ) : (
                      <ul style={{ margin: 0, paddingLeft: "18px" }}>
                        {comments.map((comment) => (
                          <li key={comment.id} style={{ marginBottom: "8px" }}>
                            <div style={{ fontSize: "13px", color: "#374151" }}>
                              <strong>{comment.author_name || "Unknown"}</strong> ·{" "}
                              {formatTime(comment.created_at)}
                            </div>
                            <div>{comment.content}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h4 style={{ margin: "0 0 8px 0" }}>Activity</h4>
                    {activities.length === 0 ? (
                      <p style={{ margin: 0, color: "#666" }}>No activity yet.</p>
                    ) : (
                      <ul style={{ margin: 0, paddingLeft: "18px" }}>
                        {activities.map((activity) => (
                          <li key={activity.id} style={{ marginBottom: "8px" }}>
                            <div style={{ fontSize: "13px", color: "#374151" }}>
                              <strong>{activity.actor_name || "Unknown"}</strong> · {activity.action} ·{" "}
                              {formatTime(activity.created_at)}
                            </div>
                            {activity.details ? (
                              <div style={{ color: "#4b5563" }}>{activity.details}</div>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : null}
        </>
      )}
    </li>
  );
}

export default IssueItem;
