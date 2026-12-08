export default function StatusBadge({ status }) {
  const value = String(status || "PENDING").toUpperCase();
  return <span className={`badge ${value.toLowerCase()}`}>{value}</span>;
}
