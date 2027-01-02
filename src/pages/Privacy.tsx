import type { ReactNode } from 'react';
import Kicker from '../components/Kicker';
import ReferenceSheet from '../components/ReferenceSheet';

const LAST_UPDATED = '13 October 2026';
const REPOSITORY_URL = 'https://github.com/theted/snippets';
const GOOGLE_PRIVACY_URL = 'https://policies.google.com/privacy';

const linkClass = 'text-[var(--color-text)] underline underline-offset-4 hover:opacity-80';

type Section = {
  label: string;
  body: ReactNode;
};

const sections: Section[] = [
  {
    label: 'Signing in with Google',
    body: (
      <>
        Anyone can read snippets without an account. You only need to sign in with Google to
        create snippets, or to edit and delete your own. Signing in gives us your Google account
        ID, email address, name and profile picture, and nothing else: no access to your Gmail,
        Drive, contacts or anything else in your Google account. We store these details so we
        know which snippets are yours.
      </>
    ),
  },
  {
    label: 'Your snippets',
    body: (
      <>
        Snippets are public. Anyone can read a snippet you create. Each snippet is linked to your
        account so that only you can change it, but your name and email address are not shown
        next to it.
      </>
    ),
  },
  {
    label: 'Cookies and browser storage',
    body: (
      <>
        Signing in sets one cookie that keeps you signed in for up to seven days, and signing out
        removes it. Your browser&apos;s local storage holds your preferences (theme, layout, line
        numbers), your favorites, a cache of snippets for faster loading, and your signed-in name,
        email address and picture for display. This data stays in your browser, and clearing this
        site&apos;s data removes it.
      </>
    ),
  },
  {
    label: 'Visit counter',
    body: (
      <>
        Each page you open sends one request to our visit counter at visits.sundbergsolutions.se.
        It keeps daily totals: page views, how many different visitors came that day, and the domain
        of the site that linked you here. The counter sets no cookie and keeps no IP address. To
        count each visitor once, it also keeps a one-way code made from your IP address and browser
        type, with the days you came. The code stays the same between visits, is different on each
        of our sites, and is deleted after a year.
      </>
    ),
  },
  {
    label: 'Google sign-in and server logs',
    body: (
      <>
        The sign-in button is loaded from Google, and{' '}
        <a className={linkClass} href={GOOGLE_PRIVACY_URL} target="_blank" rel="noreferrer">
          Google&apos;s privacy policy
        </a>{' '}
        covers that interaction. Our web server keeps standard access logs (IP address, time,
        requested page and browser type), which are used only to run and secure the site. Apart
        from the visit counter, there are no analytics, ads or third-party trackers.
      </>
    ),
  },
  {
    label: 'Where your data is kept',
    body: (
      <>
        Snippets runs on Amazon Web Services in Ireland (eu-west-1). We never sell or share your
        data with anyone else.
      </>
    ),
  },
  {
    label: 'Deleting your data',
    body: (
      <>
        To have your account and snippets deleted, or to ask what we hold about you, open an issue
        on{' '}
        <a className={linkClass} href={REPOSITORY_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>{' '}
        or reply to the support address shown on Google&apos;s sign-in screen.
      </>
    ),
  },
];

const bodyClass = 'max-w-2xl text-sm leading-7 text-[var(--color-text-muted)]';

const Privacy = () => (
  <ReferenceSheet
    kicker={`Last updated ${LAST_UPDATED}`}
    title="Privacy Policy"
    intro="Snippets is a personal code archive. It collects as little as it can, and this page explains what that is."
  >
    {sections.map(({ label, body }) => (
      <section key={label} className="mt-10">
        <Kicker className="mb-3 text-[0.65rem] tracking-[0.36em]">{label}</Kicker>
        <p className={bodyClass}>{body}</p>
      </section>
    ))}
  </ReferenceSheet>
);

export default Privacy;
