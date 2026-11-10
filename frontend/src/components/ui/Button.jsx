const variants = {
  primary: 'primary',
  quiet: 'link',
  outline: 'button-outline',
  send: 'send',
}

export default function Button({ variant = 'primary', type = 'button', className = '', loading = false, disabled = false, children, ...props }) {
  const classes = [variants[variant] || variants.primary, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
    {loading ? 'Please wait…' : children}
  </button>
}
