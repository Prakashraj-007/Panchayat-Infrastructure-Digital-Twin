const timeFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** Says that a list or form is the copy kept on the phone. */
export function CopyNote({ savedAt }: { savedAt: number | null }) {
  if (savedAt === null) return null
  return <p className="text-sm text-muted">No answer from the server. This is the copy from {timeFormat.format(savedAt)}.</p>
}
