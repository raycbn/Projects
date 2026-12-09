import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'
import { BRAND_EMAILS, PUBLIC_CONTACT_EMAIL } from '@/lib/brandEmails'
import { useT } from '@/i18n/i18n'
import { LEGAL, type LegalBlock, type LegalPageId } from '@/content/legal/legalContent'

const contact = PUBLIC_CONTACT_EMAIL
const hello = BRAND_EMAILS.hello

/** [label](/path) → <Link>, `code` → <code>, {contact}/{hello} → emails. */
export function renderLegalInline(text: string): ReactNode[] {
  const filled = text.replaceAll('{contact}', contact).replaceAll('{hello}', hello)
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\((\/[^)\s]*)\)|`([^`]+)`/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(filled))) {
    if (m.index > last) out.push(<Fragment key={i++}>{filled.slice(last, m.index)}</Fragment>)
    if (m[1] !== undefined) {
      out.push(
        <Link key={i++} className="underline" to={m[2]}>
          {m[1]}
        </Link>,
      )
    } else {
      out.push(<code key={i++}>{m[3]}</code>)
    }
    last = m.index + m[0].length
  }
  if (last < filled.length) out.push(<Fragment key={i++}>{filled.slice(last)}</Fragment>)
  return out
}

function Block({ block }: { block: LegalBlock }) {
  if ('h' in block) {
    return <h2 className="font-display text-xl font-bold text-[var(--color-forest)]">{block.h}</h2>
  }
  if ('p' in block) return <p>{renderLegalInline(block.p)}</p>
  if ('ul' in block) {
    return (
      <ul className="list-disc space-y-1 pl-5">
        {block.ul.map((li, i) => (
          <li key={i}>{renderLegalInline(li)}</li>
        ))}
      </ul>
    )
  }
  return (
    <ol className="list-decimal space-y-1 pl-5">
      {block.ol.map((li, i) => (
        <li key={i}>{renderLegalInline(li)}</li>
      ))}
    </ol>
  )
}

function LegalPage({ id, path }: { id: LegalPageId; path: string }) {
  const { locale } = useT()
  const doc = (LEGAL[locale] ?? LEGAL.es)[id]
  usePageMeta({ title: doc.metaTitle, description: doc.description, path })
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-24" lang={locale}>
      <h1 className="font-display text-3xl font-extrabold text-[var(--color-forest)]">{doc.title}</h1>
      {doc.updated ? <p className="mt-2 text-xs text-[var(--color-stone)]">{doc.updated}</p> : null}
      {doc.notice ? (
        <p className="mt-3 rounded-xl bg-[var(--color-mist)] px-3 py-2 text-xs text-[var(--color-stone)]">
          {doc.notice}
        </p>
      ) : null}
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-[var(--color-stone)]">
        {doc.blocks.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </div>
    </main>
  )
}

export function PrivacyPage() {
  return <LegalPage id="privacy" path="/privacidad" />
}

export function CookiesPage() {
  return <LegalPage id="cookies" path="/cookies" />
}

export function TermsPage() {
  return <LegalPage id="terms" path="/terminos" />
}

export function DeleteAccountInfoPage() {
  return <LegalPage id="deleteAccount" path="/eliminar-cuenta" />
}
