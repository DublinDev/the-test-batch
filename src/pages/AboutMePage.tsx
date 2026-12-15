import { Link } from 'react-router';
import { formatPeriod, type Profile } from '../content/profile';
import ui from '../styles/ui.module.css';
import styles from './pages.module.css';
import { usePageTitle } from './usePageTitle';

const SECTIONS = [
  { id: 'about-me', name: 'About' },
  { id: 'experience', name: 'Experience' },
  { id: 'projects', name: 'Projects' },
  { id: 'skills', name: 'Skills' },
  { id: 'credentials', name: 'Credentials' },
  { id: 'personal', name: 'Personal' },
];

function Tags({ items, label }: { items: string[]; label: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={ui.tags} aria-label={label}>
      {items.map((item) => (
        <li key={item} className={ui.tag}>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The person behind the site. See src/content/profile.ts for where the text comes from. */
export function AboutMePage({ profile }: { profile: Profile }) {
  usePageTitle(profile.name);
  return (
    <div className={`${styles.about} ${styles.profile}`}>
      <header>
        <h1>{profile.name}</h1>
        <p className={styles.profileRole}>{profile.role}</p>
        <p className={styles.heroLead}>{profile.intro}</p>
        <ul className={styles.profileLinks} aria-label="Profile links">
          {profile.links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className={ui.buttonSecondary}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </header>

      <nav aria-label="Profile sections" className={styles.profileNav}>
        <ul>
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{section.name}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="about-me">
        <h2 id="about-me">About</h2>
        {profile.about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p>
          New here? <Link to="/about">Read how the site works</Link>.
        </p>
      </section>

      <section aria-labelledby="experience">
        <h2 id="experience">Experience</h2>
        {profile.jobs.map((job) => (
          <article key={`${job.company}-${job.start}`} className={`${ui.card} ${styles.profileCard}`} aria-label={job.company}>
            <div className={styles.profileCardHead}>
              <h3>{job.company}</h3>
              <p className={ui.muted}>{formatPeriod(job)}</p>
            </div>
            <p className={styles.profileJob}>{job.role}</p>
            {job.summary && <p>{job.summary}</p>}
            <Tags items={job.skills} label="Skills used" />
          </article>
        ))}
      </section>

      <section aria-labelledby="projects">
        <h2 id="projects">Projects</h2>
        {profile.projects.map((project) => (
          <article key={project.name} className={`${ui.card} ${styles.profileCard}`} aria-label={project.name}>
            <div className={styles.profileCardHead}>
              <h3>{project.name}</h3>
              <p className={ui.muted}>{project.context}</p>
            </div>
            <p>{project.description}</p>
            <Tags items={project.skills} label="Skills used" />
            {project.link && (
              <p>
                <a href={project.link.href}>{project.link.label}</a>
              </p>
            )}
          </article>
        ))}
      </section>

      <section aria-labelledby="skills">
        <h2 id="skills">Skills</h2>
        {profile.skills.map((group) => (
          <div key={group.area} className={styles.skillGroup}>
            <h3>{group.area}</h3>
            <Tags items={group.items} label={group.area} />
          </div>
        ))}
      </section>

      <section aria-labelledby="credentials">
        <h2 id="credentials">Credentials</h2>
        <ul>
          {profile.credentials.map((credential) => (
            <li key={credential}>{credential}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="personal">
        <h2 id="personal">Personal</h2>
        <ul>
          {profile.personal.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
