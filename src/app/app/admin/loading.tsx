export default function AdminLoading() {
  return <main className="content-shell admin-loading" aria-busy="true" aria-label="Loading administrator page"><div className="admin-skeleton admin-skeleton-title" /><div className="admin-skeleton-grid">{[0, 1, 2, 3].map((item) => <div className="admin-skeleton admin-skeleton-card" key={item} />)}</div><div className="admin-skeleton-columns"><div className="admin-skeleton admin-skeleton-panel" /><div className="admin-skeleton admin-skeleton-panel" /></div><span className="sr-only">Loading administrator page…</span></main>;
}
