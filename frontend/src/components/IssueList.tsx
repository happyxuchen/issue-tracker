import IssueItem from "./IssueItem";
import { Issue, UserOption } from "../types/issue";

type IssueListProps = {
  issues: Issue[];
  currentUserId: number;
  users: UserOption[];
  handleDelete: (id: number) => void;
  onStatusChange: (issue: Issue, nextStatus: string) => void;
  fetchIssues: () => Promise<void>;
  onSessionExpired?: () => void;
};

function IssueList({
  issues,
  currentUserId,
  users,
  handleDelete,
  onStatusChange,
  fetchIssues,
  onSessionExpired,
}: IssueListProps) {
  if (issues.length === 0) {
    return <p>No issues found.</p>;
  }

  return (
    <ul style={{ padding: 0 }}>
      {issues.map((issue) => (
        <IssueItem
          key={issue.id}
          issue={issue}
          currentUserId={currentUserId}
          users={users}
          handleDelete={handleDelete}
          onStatusChange={onStatusChange}
          fetchIssues={fetchIssues}
          onSessionExpired={onSessionExpired}
        />
      ))}
    </ul>
  );
}

export default IssueList;
