export function getCustomTimestamp(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0'); // DD
  const month = String(date.getMonth() + 1).padStart(2, '0'); // MM (0-indexed)
  const year = String(date.getFullYear()).slice(-2); // YY (last 2 digits)
  const hours = String(date.getHours()).padStart(2, '0'); // HH
  const minutes = String(date.getMinutes()).padStart(2, '0'); // mm

  return `${day}${month}${year}${hours}${minutes}`;
}
