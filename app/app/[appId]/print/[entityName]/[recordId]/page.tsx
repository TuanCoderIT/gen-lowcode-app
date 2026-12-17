import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/dynamic/PrintButton";
import { loadPrintDocument } from "@/server/services/printDocument";
import styles from "./print.module.css";

export const metadata = { title: "Xem trước chứng từ", robots: { index: false, follow: false } };

export default async function PrintDocumentPage({ params }: {
  params: Promise<{ appId: string; entityName: string; recordId: string }>;
}) {
  const { appId, entityName, recordId } = await params;
  const document = await loadPrintDocument(appId, entityName, recordId);
  if (!document) notFound();
  const receipt = document.paper === "receipt80";
  return (
    <main className={styles.preview}>
      <style>{receipt ? "@page { margin: 3mm; }" : "@page { size: A4; margin: 12mm; }"}</style>
      <nav className={styles.toolbar} aria-label="Thao tác bản in">
        <Link href={`/app/${encodeURIComponent(appId)}`} className="text-sm font-medium underline underline-offset-4">Về ứng dụng</Link>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="text-xs text-slate-600">{receipt ? "Chọn giấy cuộn 80 mm trong hộp thoại in" : "Khổ A4"}</span>
          <PrintButton />
        </div>
      </nav>
      <article className={`${styles.sheet} ${receipt ? styles.receipt : ""}`}>
        <header className={styles.heading}>
          <p>{document.appName}</p>
          <h1>{document.title}</h1>
        </header>
        {document.header.length > 0 && (
          <dl className={styles.info}>
            {document.header.map(({ label, value }, index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        {document.columns.length > 0 && (
          <table className={styles.lines} aria-label="Chi tiết chứng từ">
            <thead><tr>{document.columns.map((label, index) => <th scope="col" key={index}>{label}</th>)}</tr></thead>
            <tbody>{document.rows.length > 0 ? document.rows.map((row, index) => (
              <tr key={index}>{row.map((value, column) => <td key={column}>{value}</td>)}</tr>
            )) : <tr><td colSpan={document.columns.length}>Chưa có dòng chi tiết.</td></tr>}</tbody>
          </table>
        )}
        {document.totals.length > 0 && (
          <dl className={styles.totals}>
            {document.totals.map(({ label, value }, index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
        {document.footer && <footer className={styles.footer}>{document.footer}</footer>}
      </article>
    </main>
  );
}
