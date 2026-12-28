import { Link } from "react-router-dom";
import "./LegalAcceptanceFields.css";

export default function LegalAcceptanceFields({
  value,
  onChange,
  disabled = false,
}) {
  function update(field, checked) {
    onChange((previous) => ({
      ...previous,
      [field]: checked,
    }));
  }

  return (
    <fieldset
      className="auth-legal-fields"
      disabled={disabled}
    >
      <legend>Legal agreements</legend>

      <div className="auth-legal-notice">
        Private beta - preliminary policies.
      </div>

      <label className="auth-legal-option">
        <input
          type="checkbox"
          checked={value.termsAccepted}
          onChange={(event) =>
            update("termsAccepted", event.target.checked)
          }
          required
        />

        <span>
          I agree to the{" "}
          <Link to="/legal/terms" target="_blank" rel="noopener noreferrer">
            Terms of Service
          </Link>
          ,{" "}
          <Link to="/legal/community" target="_blank" rel="noopener noreferrer">
            Community Guidelines
          </Link>
          {" "}and{" "}
          <Link to="/legal/recruitment" target="_blank" rel="noopener noreferrer">
            Recruitment Policy
          </Link>
          .
        </span>
      </label>

      <label className="auth-legal-option">
        <input
          type="checkbox"
          checked={value.privacyAcknowledged}
          onChange={(event) =>
            update("privacyAcknowledged", event.target.checked)
          }
          required
        />

        <span>
          I acknowledge that I have read the{" "}
          <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      <label className="auth-legal-option">
        <input
          type="checkbox"
          checked={value.adultConfirmed}
          onChange={(event) =>
            update("adultConfirmed", event.target.checked)
          }
          required
        />

        <span>
          I confirm that I am at least 18 years old.
        </span>
      </label>

      <div className="auth-legal-information">
        <Link to="/legal/data-protection" target="_blank" rel="noopener noreferrer">
          Your data rights
        </Link>

        <span aria-hidden="true"> | </span>

        <Link to="/legal/cookies" target="_blank" rel="noopener noreferrer">
          Cookie Policy
        </Link>
      </div>
    </fieldset>
  );
}
