import { Link } from 'react-router-dom';

// EMFBAI logo: the storefront SVG icon followed by the "EMFBAI" wordmark.
export default function Logo({ onClick }) {
  return (
    <Link to="/" className="brand" onClick={onClick} aria-label="EMFBAI — home">
      <img src="/gemini-svg.svg" className="brand-mark" alt="" aria-hidden="true" />
      <span className="brand-name">EMFBAI</span>
    </Link>
  );
}
