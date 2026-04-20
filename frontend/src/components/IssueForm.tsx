import type { UserOption } from "../types/issue";

type IssueFormProps = {
  title: string;
  description: string;
  priority: string;
  assigneeId: string;
  users: UserOption[];
  setTitle: (value: string) => void;
  setDescription: (value: string) => void;
  setPriority: (value: string) => void;
  setAssigneeId: (value: string) => void;
  handleCreate: () => void;
};

function IssueForm({
  title,
  description,
  priority,
  assigneeId,
  users,
  setTitle,
  setDescription,
  setPriority,
  setAssigneeId,
  handleCreate,
}: IssueFormProps) {
  return (
    <div
      style={{
        marginBottom: "24px",
        padding: "20px",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        backgroundColor: "#fafafa",
      }}
    >
      <h2 style={{ marginTop: 0 }}>Create Issue</h2>

      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{
          display: "block",
          marginBottom: "12px",
          width: "100%",
          padding: "10px 12px",
          borderRadius: "8px",
          border: "1px solid #ccc",
          boxSizing: "border-box",
        }}
      />

      <textarea
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        style={{
          display: "block",
          marginBottom: "12px",
          width: "100%",
          minHeight: "100px",
          padding: "10px 12px",
          borderRadius: "8px",
          border: "1px solid #ccc",
          boxSizing: "border-box",
        }}
      />

      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        style={{
          display: "block",
          marginBottom: "12px",
          width: "100%",
          padding: "10px 12px",
          borderRadius: "8px",
          border: "1px solid #ccc",
          boxSizing: "border-box",
        }}
      >
        <option value="low">Low Priority</option>
        <option value="medium">Medium Priority</option>
        <option value="high">High Priority</option>
      </select>

      <label
        htmlFor="create-assignee"
        style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#374151" }}
      >
        Assignee (optional)
      </label>
      <select
        id="create-assignee"
        value={assigneeId}
        onChange={(e) => setAssigneeId(e.target.value)}
        style={{
          display: "block",
          marginBottom: "12px",
          width: "100%",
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
        onClick={handleCreate}
        style={{
          padding: "10px 16px",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
        }}
      >
        Create
      </button>
    </div>
  );
}

export default IssueForm;
