import { useCallback, useEffect, useState } from "react";
import IssueForm from "./components/IssueForm";
import IssueFilter from "./components/IssueFilter";
import { Issue, IssuePageMeta, UserOption } from "./types/issue";
import IssueList from "./components/IssueList";
import SearchBar from "./components/SearchBar";
import AuthPage from "./components/AuthPage";
import { apiFetch } from "./api";
import type { AuthUser } from "./types/user";

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [priority, setPriority] = useState("medium");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assignment, setAssignment] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [pageMeta, setPageMeta] = useState<IssuePageMeta>({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 0,
    has_next: false,
    has_prev: false,
  });

  const refreshUser = useCallback(() => {
    return apiFetch("/api/me").then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        setUser(data.user as AuthUser);
      } else {
        setUser(null);
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/me")
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setUser(data.user as AuthUser);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch("/api/users")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) setUsers(data);
      })
      .catch(() => {});
  }, [user]);

  const fetchIssues = useCallback(
    (targetPage?: number) => {
      const page = targetPage ?? pageMeta.page;
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("per_page", String(pageMeta.per_page));
      if (filter !== "all") params.set("status", filter);
      if (priorityFilter !== "all") params.set("priority", priorityFilter);
      if (assignment !== "all") params.set("assignment", assignment);
      if (searchTerm.trim()) params.set("q", searchTerm.trim());
      params.set("sort_by", sortBy);
      params.set("sort_order", sortOrder);

      return apiFetch(`/api/issues?${params.toString()}`).then(async (res) => {
        if (res.status === 401) {
          setUser(null);
          setIssues([]);
          return;
        }
        const data = await res.json();
        const nextItems = Array.isArray(data.items) ? data.items : [];
        const nextMeta = data.meta as IssuePageMeta | undefined;
        setIssues(nextItems);
        if (nextMeta) {
          setPageMeta(nextMeta);
        }
      });
    },
    [
      assignment,
      filter,
      pageMeta.page,
      pageMeta.per_page,
      priorityFilter,
      searchTerm,
      sortBy,
      sortOrder,
    ]
  );

  useEffect(() => {
    if (!user) return;
    fetchIssues(1);
  }, [user, assignment, filter, priorityFilter, searchTerm, sortBy, sortOrder, fetchIssues]);

  const goToPage = (nextPage: number) => {
    if (nextPage <= 0) return;
    fetchIssues(nextPage);
  };

  const handleLogout = () => {
    apiFetch("/api/logout", { method: "POST" }).then(() => {
      setUser(null);
      setIssues([]);
      setUsers([]);
    });
  };

  const handleCreate = () => {
    if (!title) {
      alert("Title is required");
      return;
    }

    const body: Record<string, unknown> = {
      title,
      description,
      status: "todo",
      priority,
    };
    if (assigneeId !== "") {
      body.assignee_id = Number(assigneeId);
    }

    apiFetch("/api/issues", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        if (res.status === 401) {
          setUser(null);
          return false;
        }
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          alert(typeof errBody.error === "string" ? errBody.error : "Failed to create issue.");
          return false;
        }
        await res.json();
        return true;
      })
      .then((ok) => {
        if (!ok) return;
        setTitle("");
        setDescription("");
        setPriority("medium");
        setAssigneeId("");
        fetchIssues(1);
      });
  };

  const handleDelete = (id: number) => {
    apiFetch(`/api/issues/${id}`, {
      method: "DELETE",
    })
      .then(async (res) => {
        if (res.status === 401) {
          setUser(null);
          return false;
        }
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          alert(typeof errBody.error === "string" ? errBody.error : "Failed to delete issue.");
          return false;
        }
        await res.json();
        return true;
      })
      .then((ok) => {
        if (ok) fetchIssues();
      });
  };

  const handleStatusChange = (issue: Issue, nextStatus: string) => {
    apiFetch(`/api/issues/${issue.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: issue.title,
        description: issue.description,
        status: nextStatus,
        priority: issue.priority,
        assignee_id: issue.assignee_id ?? null,
      }),
    })
      .then(async (res) => {
        if (res.status === 401) {
          setUser(null);
          return false;
        }
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          alert(typeof errBody.error === "string" ? errBody.error : "Failed to update status.");
          return false;
        }
        await res.json();
        return true;
      })
      .then((ok) => {
        if (ok) fetchIssues();
      });
  };

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f5f7fb",
          fontFamily: "Arial, sans-serif",
          color: "#666",
        }}
      >
        Loading…
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={() => refreshUser()} />;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f5f7fb",
        padding: "32px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          padding: "32px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
        }}
      >
        <div
          style={{
            marginBottom: "24px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "32px" }}>Issue Tracker</h1>
            <p style={{ marginTop: "8px", color: "#666" }}>
              Hi, {user.username}. Here are issues you created or that are assigned to you.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              backgroundColor: "#fff",
              cursor: "pointer",
              fontSize: "14px",
              color: "#111827",
            }}
          >
            Sign out
          </button>
        </div>

        <IssueForm
          title={title}
          description={description}
          priority={priority}
          assigneeId={assigneeId}
          users={users}
          setTitle={setTitle}
          setDescription={setDescription}
          setPriority={setPriority}
          setAssigneeId={setAssigneeId}
          handleCreate={handleCreate}
        />

        <IssueFilter filter={filter} setFilter={setFilter} />
        <SearchBar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />

        <div
          style={{
            marginBottom: "20px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "10px",
          }}
        >
          <select
            value={assignment}
            onChange={(e) => setAssignment(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          >
            <option value="all">All (related to me)</option>
            <option value="created">Created by me</option>
            <option value="assigned">Assigned to me</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          >
            <option value="created_at">Sort by Created Time</option>
            <option value="updated_at">Sort by Updated Time</option>
            <option value="title">Sort by Title</option>
            <option value="priority">Sort by Priority</option>
            <option value="status">Sort by Status</option>
          </select>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
          <select
            value={pageMeta.per_page}
            onChange={(e) => {
              setPageMeta((prev) => ({
                ...prev,
                per_page: Number(e.target.value),
              }));
            }}
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          >
            <option value={5}>5 / page</option>
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
          </select>
        </div>

        <IssueList
          issues={issues}
          currentUserId={user.id}
          users={users}
          handleDelete={handleDelete}
          onStatusChange={handleStatusChange}
          fetchIssues={fetchIssues}
          onSessionExpired={() => setUser(null)}
        />

        <div
          style={{
            marginTop: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <p style={{ margin: 0, color: "#666", fontSize: "14px" }}>
            Total {pageMeta.total} issues · Page {pageMeta.page}/
            {Math.max(pageMeta.pages, 1)}
          </p>
          <div>
            <button
              type="button"
              onClick={() => goToPage(pageMeta.page - 1)}
              disabled={!pageMeta.has_prev}
              style={{
                marginRight: "8px",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #d1d5db",
                cursor: pageMeta.has_prev ? "pointer" : "not-allowed",
                backgroundColor: "#fff",
              }}
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => goToPage(pageMeta.page + 1)}
              disabled={!pageMeta.has_next}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #d1d5db",
                cursor: pageMeta.has_next ? "pointer" : "not-allowed",
                backgroundColor: "#fff",
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
