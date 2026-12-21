// Product page: "Pay by UPI" and "Cash on Delivery" cards with the price of each,
// so shoppers see what they save with UPI. The card they pick is selected at checkout.
// Prices follow the store settings (Admin → Settings); checkout still works them out on the server.
import { Banknote, Lightbulb, Smartphone, Truck } from "lucide-react";
import { rupees } from "../../utils/format";

const days = (delivery) => (delivery ? ` · Delivery in ${delivery.minDays}–${delivery.maxDays} days` : "");

const saving = ({ save, savePercent }) => (save > 0 ? `You save ${rupees(save)} (${savePercent}%)` : "");

export default function PriceCards({ options, choice, onChoose }) {
  const { upi, cod } = options;
  if (!upi || !cod) return null;
  // The COD amounts include delivery when it is charged.
  const codTotal = cod.price + options.shipping;
  const advance = Math.min(cod.advance, codTotal);
  const upiSavesMore = cod.price - upi.price;

  return (
    <div className="sf-paycards-wrap">
      <div className="sf-paycards" role="radiogroup" aria-label="How do you want to pay?">
        <label className={`sf-paycard ${choice === "upi" ? "active" : ""}`}>
          <input type="radio" name="pay-choice" value="upi" checked={choice === "upi"} onChange={() => onChoose("upi")} />
          <span className="sf-paycard-head">
            <span className="sf-paycard-dot" aria-hidden="true" />
            <Smartphone aria-hidden="true" />
            <strong>Pay by UPI</strong>
          </span>
          {upiSavesMore > 0 && <span className="sf-paycard-badge">Best price</span>}
          <span className="sf-paycard-price">{rupees(upi.price)}</span>
          <small>
            {[upi.percent > 0 && `Extra ${upi.percent}% off`, saving(upi)].filter(Boolean).join(" · ")}
            {days(upi.delivery)}
          </small>
        </label>

        <label className={`sf-paycard ${choice === "cod" ? "active" : ""}`}>
          <input type="radio" name="pay-choice" value="cod" checked={choice === "cod"} onChange={() => onChoose("cod")} />
          <span className="sf-paycard-head">
            <span className="sf-paycard-dot" aria-hidden="true" />
            <Banknote aria-hidden="true" />
            <strong>Cash on Delivery</strong>
          </span>
          <span className="sf-paycard-price">{rupees(cod.price)}</span>
          <small>
            {[
              saving(cod),
              advance > 0 ? `Pay ${rupees(advance)} online now, ${rupees(codTotal - advance)} on delivery` : "Pay in cash on delivery",
            ]
              .filter(Boolean)
              .join(" · ")}
            {days(cod.delivery)}
          </small>
        </label>
      </div>

      {upiSavesMore > 0 && (
        <p className="sf-paycards-note">
          <Lightbulb aria-hidden="true" />
          <span>
            Paying by UPI saves you <strong>{rupees(upiSavesMore)}</strong> more than Cash on Delivery.
          </span>
        </p>
      )}

      <p className="sf-paycards-ship">
        <Truck aria-hidden="true" />
        {options.shipping > 0
          ? `Delivery ${rupees(options.shipping)}${options.freeAbove > 0 ? ` · free on orders above ${rupees(options.freeAbove)}` : ""}`
          : "Free delivery across India"}
      </p>
    </div>
  );
}
