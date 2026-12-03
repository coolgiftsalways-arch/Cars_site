import { Link } from "react-router-dom";
import "../Style/Shop.css";

export default function Footer() {
  return (
    <footer className="sf-footer">
      <div className="sf-footer-inner">
        <div>
          <strong className="sf-footer-brand">
            AUTO<span>GADGETE</span>.
          </strong>
          <p>Accessories and performance essentials for the way you ride, drive and explore.</p>
        </div>
        <nav aria-label="Footer">
          <Link to="/shop">Shop</Link>
          <Link to="/track-order">Track order</Link>
          <Link to="/account">My account</Link>
          <Link to="/cart">Cart</Link>
        </nav>
      </div>
      <p className="sf-footer-note">© {new Date().getFullYear()} AutoGadgete · Secure payments by Razorpay · Cash on Delivery available</p>
    </footer>
  );
}
