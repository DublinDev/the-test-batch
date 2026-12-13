import { Link } from 'react-router';
import ui from '../styles/ui.module.css';
import { usePageTitle } from './usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div className={ui.narrow}>
      <h1>That page is not on the menu</h1>
      <p>The page you asked for does not exist. It may have been eaten.</p>
      <Link to="/" className={ui.button}>
        Back to the shop
      </Link>
    </div>
  );
}
