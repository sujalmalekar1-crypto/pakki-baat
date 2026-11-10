export default function Card({ as: Element = 'div', className = '', children, ...props }) {
  return <Element className={className} {...props}>{children}</Element>
}
