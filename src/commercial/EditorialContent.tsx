import type { SeoPage } from '../brand/seo'

export function EditorialFaq({ faq }: Pick<SeoPage, 'faq'>) {
  if (!faq?.length) return null
  return <section className="commercial-faq-list commercial-detail-faq">
    <h2>Dúvidas frequentes</h2>
    {faq.map(({ question, answer }, index) => <details key={index}><summary>{question}</summary><p>{answer}</p></details>)}
  </section>
}

export function EditorialContent({ page, showFaq = true }: { page: SeoPage; showFaq?: boolean }) {
  return <>
    {page.body && <section className="commercial-editorial"><h2>Antes de começar</h2><p>{page.body}</p></section>}
    {showFaq && <EditorialFaq faq={page.faq} />}
  </>
}
