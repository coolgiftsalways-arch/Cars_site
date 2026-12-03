import { Link } from "react-router-dom";
import "../../Style/Shop.css";

export default function NotFound() {
  return (
    <div className="sf-page sf-empty">
      <span className="sf-kicker">404</span>
      <h1 className="sf-title">This road doesn't go anywhere.</h1>
      <Link to="/" className="sf-btn">
        Back home
      </Link>
    </div>
  );
}
