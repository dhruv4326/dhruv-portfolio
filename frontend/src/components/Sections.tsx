import { ABOUT, AGENTIQ, CONTACT, CONTACT_SECTION, EDUCATION, NO_LINK, PROJECTS_SECTION, RESUME, SITE, SKILLS_SECTION } from '../content'
import { PROJECTS } from '../projects'
import StackArc from './StackArc'

function MyWork({ children }: { children: string }) {
  return (
    <p className="mine">
      <span className="sticker">{AGENTIQ.myWork}</span>
      <span>{children}</span>
    </p>
  )
}

export function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <p className="tag">{ABOUT.tag}</p>
      <h2 id="about-title">{ABOUT.text}</h2>
      <div className="role">
        <p className="role-title">{ABOUT.title}</p>
        <p>{ABOUT.company}</p>
        <p className="role-when">{ABOUT.when}</p>
      </div>
    </section>
  )
}

export function AgentIQ() {
  const { pipeline, voice, tiers, more } = AGENTIQ
  return (
    <section className="band band-green" id="agentiq" aria-labelledby="agentiq-title">
      <div className="band-inner">
        <p className="tag tag-light">{AGENTIQ.tag}</p>
        <h2 id="agentiq-title" className="giant">{AGENTIQ.name}</h2>
        <p className="lead">{AGENTIQ.lead}</p>
        <p className="fine">{AGENTIQ.privacy}</p>

        <div className="cards">
          <article className="card card-wide">
            <h3>{pipeline.title}</h3>
            <p>{pipeline.text}</p>
            <ol className="flow" aria-label="Pipeline steps">
              {pipeline.steps.map((step, i) => (
                <li key={step} className={i === pipeline.steps.length - 1 ? 'last' : ''}>{step}</li>
              ))}
            </ol>
            <MyWork>{pipeline.mine}</MyWork>
          </article>

          <article className="card">
            <h3>{voice.title}</h3>
            <p>{voice.text}</p>
            <MyWork>{voice.mine}</MyWork>
          </article>

          <article className="card">
            <h3>{tiers.title}</h3>
            <ul className="pills">
              {tiers.items.map((item) => <li key={item} className="pill">{item}</li>)}
            </ul>
            <p>{tiers.text}</p>
          </article>

          {more.map((item) => (
            <article className="card" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Projects() {
  const own = PROJECTS.filter((p) => p.id !== 'agentiq')
  return (
    <section className="projects" id="projects" aria-labelledby="projects-title">
      <p className="tag">{PROJECTS_SECTION.tag}</p>
      <h2 id="projects-title" className="section-title">{PROJECTS_SECTION.title}</h2>
      <div className="project-grid">
        {own.map((p) => (
          <article className="project" id={p.id} key={p.id}>
            <h3>{p.name}</h3>
            <p>{p.summary}</p>
            <ul className="pills">
              {p.tech.map((t) => <li key={t} className="pill pill-green">{t}</li>)}
            </ul>
            <div className="btn-row left">
              {p.links.length === 0 && <span className="no-link">{NO_LINK}</span>}
              {p.links.map((l) => (
                <a key={l.href} className="btn primary small" href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}<span className="sr-only"> for {p.name} (opens in a new tab)</span>
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export function Skills() {
  return (
    <section className="band band-ink" id="skills" aria-labelledby="skills-title">
      <div className="band-inner">
        <div className="stack-top">
          <div className="stack-copy">
            <ul className="pills" aria-label="Areas">
              {SKILLS_SECTION.pills.map((p) => <li key={p} className="pill pill-outline pill-big">{p}</li>)}
            </ul>
            <h2 id="skills-title" className="section-title">{SKILLS_SECTION.title}</h2>
            <p className="lead">{SKILLS_SECTION.text}</p>
            <a className="btn btn-cream" href={SKILLS_SECTION.cta.href}>{SKILLS_SECTION.cta.label}</a>
          </div>

          {/* Decorative: a phone-style panel that walks through the AgentIQ pipeline, and tool tiles on a curve. */}
          <div className="phone" aria-hidden="true">
            <p className="phone-title">{SKILLS_SECTION.phone.title}</p>
            <p className="phone-caption">{SKILLS_SECTION.phone.caption}</p>
            <ol>
              {AGENTIQ.pipeline.steps.map((step, i, all) => (
                <li key={step} className={i === all.length - 1 ? 'done' : ''}><span>✓</span>{step}</li>
              ))}
            </ol>
            <div className="phone-bar">
              <i>×</i>
              <svg viewBox="0 0 60 24" focusable="false">
                {[4, 10, 16, 22, 28, 34, 40, 46, 52].map((x, k) => (
                  <rect key={x} x={x} y={12 - [4, 8, 5, 11, 7, 10, 4, 8, 3][k]} width="3" height={[8, 16, 10, 22, 14, 20, 8, 16, 6][k]} rx="1.5" />
                ))}
              </svg>
              <i>●</i>
            </div>
          </div>
          <StackArc />
        </div>

        <div className="skill-groups">
          {SKILLS_SECTION.groups.map((group) => (
            <div key={group.name}>
              <h3>{group.name}</h3>
              <ul className="pills">
                {group.items.map((item, i) => (
                  <li key={item} className={`pill pill-outline${i === 0 ? ' tilt' : ''}`}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Education() {
  return (
    <section className="education" id="education" aria-labelledby="education-title">
      <p className="tag">{EDUCATION.tag}</p>
      <h2 id="education-title" className="section-title">{EDUCATION.degree}</h2>
      <p className="education-line">{EDUCATION.school}, {EDUCATION.when}</p>
    </section>
  )
}

export function Contact() {
  return (
    <section className="band band-green" id="contact" aria-labelledby="contact-title">
      <div className="band-inner">
        <p className="tag tag-light">{CONTACT_SECTION.tag}</p>
        <h2 id="contact-title" className="giant">{CONTACT_SECTION.title}</h2>
        <p className="lead">{CONTACT_SECTION.text}</p>
        <div className="btn-row left">
          {CONTACT_SECTION.links.map((link, i) => (
            <a
              key={link.label}
              className={`btn btn-light${i === 0 ? ' primary' : ''}`}
              href={link.href}
              {...(i === 0 ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
            >
              {link.label}: {link.value}
            </a>
          ))}
          {__HAS_RESUME__ && <a className="btn btn-light" href={RESUME.href} download>{RESUME.label}</a>}
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-links">
        <p>© {new Date().getFullYear()} {SITE.name}</p>
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href={CONTACT.github} target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
      <p className="wordmark" aria-hidden="true">{SITE.short}</p>
    </footer>
  )
}
