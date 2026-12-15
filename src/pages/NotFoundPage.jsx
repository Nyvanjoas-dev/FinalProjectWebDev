import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="container page-section">
      <div className="card">
        <EmptyState
          icon={Search}
          title="Page not found"
          description="The page you are looking for does not exist or may have been moved."
          action={
            <div className="button-row">
              <Link to="/" className="btn btn-primary">
                Back to home
              </Link>
              <Link to="/explore" className="btn btn-secondary">
                Explore items
              </Link>
            </div>
          }
        />
      </div>
    </div>
  );
}
