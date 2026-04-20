type SearchBarProps = {
    searchTerm: string;
    setSearchTerm: (value: string) => void;
  };
  
  function SearchBar({ searchTerm, setSearchTerm }: SearchBarProps) {
    return (
      <div style={{ marginBottom: "24px" }}>
        <h2>Search Issues</h2>
  
        <input
          type="text"
          placeholder="Search by title..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: "8px",
            border: "1px solid #ccc",
            boxSizing: "border-box",
          }}
        />
      </div>
    );
  }
  
  export default SearchBar;