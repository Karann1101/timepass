import './auth-portal.css'

export default function AuthPortalLayout({ title, subtitle, children }) {
  return (
    <div className="auth-portal">
      <div className="auth-portal__shell">
        <header className="auth-portal__brand">
          <span className="auth-portal__brand-badge">LMS Portal</span>
          <h1 className="auth-portal__title">{title}</h1>
          {subtitle && <p className="auth-portal__subtitle">{subtitle}</p>}
        </header>
        {children}
      </div>
    </div>
  )
}
