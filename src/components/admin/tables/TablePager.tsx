import { Icon } from '../ui'
import { ROWS_PER_PAGE } from './useListView'

/** Nomor halaman di bawah tabel. Tidak tampil bila semua baris muat di satu halaman. */
export function TablePager({ page, total, noun, onPage }: { page: number; total: number; noun: string; onPage: (page: number) => void }) {
  const pageCount = Math.ceil(total / ROWS_PER_PAGE)
  if (pageCount < 2) return null
  // 1, …, halaman sekitar, …, terakhir.
  const numbers = Array.from({ length: pageCount }, (_, index) => index + 1)
    .filter(number => number === 1 || number === pageCount || Math.abs(number - page) <= 1)
  return (
    <nav className="table-pager" aria-label="Halaman tabel">
      <p>{(page - 1) * ROWS_PER_PAGE + 1}–{Math.min(page * ROWS_PER_PAGE, total)} dari {total} {noun}</p>
      <div>
        <button type="button" className="icon-button is-previous" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Halaman sebelumnya"><Icon name="next" size={16} /></button>
        {numbers.map((number, index) => (
          <span key={number}>
            {index > 0 && number - numbers[index - 1]! > 1 && <i aria-hidden="true">…</i>}
            <button type="button" aria-current={number === page ? 'page' : undefined} aria-label={`Halaman ${number}`} onClick={() => onPage(number)}>{number}</button>
          </span>
        ))}
        <button type="button" className="icon-button" disabled={page === pageCount} onClick={() => onPage(page + 1)} aria-label="Halaman berikutnya"><Icon name="next" size={16} /></button>
      </div>
    </nav>
  )
}
