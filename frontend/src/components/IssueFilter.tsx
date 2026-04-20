import { ISSUE_STATUSES, STATUS_LABELS } from "../constants/issueWorkflow";

type IssueFilterProps = {
  filter: string;
  setFilter: (value: string) => void;
};

function IssueFilter({ filter, setFilter }: IssueFilterProps) {
  const getButtonStyle = (value: string) => ({
    marginRight: "8px",
    marginBottom: "8px",
    padding: "8px 12px",
    borderRadius: "8px",
    border: filter === value ? "2px solid #111" : "1px solid #ccc",
    backgroundColor: filter === value ? "#111" : "#fff",
    color: filter === value ? "#fff" : "#111",
    cursor: "pointer",
    fontSize: "13px",
  });

  return (
    <div style={{ marginBottom: "24px" }}>
      <h2>Filter by status</h2>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={() => setFilter("all")} style={getButtonStyle("all")}>
          All
        </button>
        {ISSUE_STATUSES.map((s) => (
          <button key={s} type="button" onClick={() => setFilter(s)} style={getButtonStyle(s)}>
            {STATUS_LABELS[s] ?? s}
          </button>
        ))}
      </div>
    </div>
  );
}

export default IssueFilter;
