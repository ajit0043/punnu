export default function Pager({ page, pages, pageSize, onPage, onPageSize, noun, total }) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  const buttons = pages <= 6
    ? Array.from({ length: pages }, (_, index) => index + 1)
    : [1, 2, 3, 4, 5, "…", pages];
  if (pages > 6 && page > 5 && page < pages) buttons.splice(5, 0, page);

  return (
    <footer className="pager">
      <div className="pages">
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)}>‹</button>
        {buttons.map((item, index) => (
          item === "…"
            ? <span key={`gap-${index}`}>…</span>
            : <button key={item} type="button" className={item === page ? "on" : ""} onClick={() => onPage(item)}>{item}</button>
        ))}
      </div>
      <span>Showing {from} to {to} of {total.toLocaleString("en-IN")} {noun}</span>
      <label>
        <select value={pageSize} aria-label="Rows per page" onChange={(event) => onPageSize(Number(event.target.value))}>
          <option value={10}>10 / page</option>
          <option value={20}>20 / page</option>
          <option value={50}>50 / page</option>
        </select>
      </label>
    </footer>
  );
}
