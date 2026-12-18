import { Search, X } from 'lucide-react'

export function SearchBox({ value, onChange, placeholder = 'Cari...', ariaLabel = placeholder }) {
  return <label className="search-box"><Search size={17} /><input aria-label={ariaLabel} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>
}

export function Modal({ title, onClose, children, wide = false }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
      <header className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Tutup"><X size={19} /></button></header>
      {children}
    </section>
  </div>
}

export function EmptyState({ children = 'Belum ada data untuk ditampilkan.' }) {
  return <div className="empty-state">{children}</div>
}

export function StatusBadge({ children, tone = 'neutral' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function DataTable({ columns, rows, emptyText }) {
  if (!rows.length) return <EmptyState>{emptyText}</EmptyState>
  return <div className="table-wrap"><table><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={row.id || i}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody>
  </table></div>
}

export function FormField({ label, children, required }) {
  return <label className="form-field"><span>{label}{required && <b> *</b>}</span>{children}</label>
}
