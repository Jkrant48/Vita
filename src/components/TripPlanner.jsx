import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

const steps = ["Your details", "Your journey", "Included", "Add-ons", "Deposit"];
const includedItems = ["Hotel", "Logistics", "Activities", "Tour guide"];
const addOnOptions = [
  "Return flight",
  "Visa assistance",
  "Travel insurance",
  "Lunch and dinner plan",
];
const emptyForm = {
  fullName: "",
  phone: "",
  email: "",
  packageId: "",
  destinationId: "",
  preferredDate: "",
  travelers: "1",
  addons: [],
};

function formatPrice(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(String(value).replace(/,/g, "")));
}

function TripPlanner({
  destinations,
  packages,
  initialPackageId,
  isOpen,
  onClose,
}) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestResult, setRequestResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setError("");
      setRequestResult(null);
      setForm({ ...emptyForm, packageId: initialPackageId || "" });
    }
  }, [initialPackageId, isOpen]);

  if (!isOpen) return null;

  const selectedPackage = packages.find(
    (packageOption) => String(packageOption.id) === form.packageId,
  );
  const selectedDestination = destinations.find(
    (destination) => String(destination.id) === form.destinationId,
  );
  const selectedTrip = selectedPackage || selectedDestination;
  const packageTotal = selectedTrip
    ? Number(String(selectedTrip.price).replace(/,/g, "")) * Number(form.travelers)
    : 0;
  const depositDue = Math.round(packageTotal * 25) / 100;
  const minimumDate = new Date().toISOString().slice(0, 10);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function toggleAddon(addon) {
    setForm((current) => ({
      ...current,
      addons: current.addons.includes(addon)
        ? current.addons.filter((item) => item !== addon)
        : [...current.addons, addon],
    }));
  }

  function continueToNextStep() {
    if (step === 0) {
      if (
        form.fullName.trim().length < 2 ||
        form.phone.trim().length < 7 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
      ) {
        setError("Enter your name, a valid phone number, and email to continue.");
        return;
      }
    }

    if (step === 1) {
      const hasSelection = packages.length > 0
        ? Boolean(selectedPackage)
        : Boolean(selectedDestination);
      if (!hasSelection || !form.preferredDate) {
        setError("Choose a package or destination and preferred date to continue.");
        return;
      }
      if (!Number.isInteger(Number(form.travelers)) || Number(form.travelers) < 1 || Number(form.travelers) > 30) {
        setError("Enter a number of travellers between 1 and 30.");
        return;
      }
    }

    setError("");
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function submitRequest(event) {
    event.preventDefault();
    if (!selectedTrip) {
      setError("Please choose an available package or destination.");
      setStep(1);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const result = await apiRequest("/api/travel-requests", {
        method: "POST",
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          packageId: selectedPackage ? String(selectedPackage.id) : null,
          destinationId: selectedDestination ? String(selectedDestination.id) : null,
          preferredDate: form.preferredDate,
          travelers: Number(form.travelers),
          addons: form.addons,
        }),
      });
      setRequestResult(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="trip-planner-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <aside
        aria-labelledby="trip-planner-title"
        aria-modal="true"
        className="trip-planner"
        role="dialog"
      >
        <div className="trip-planner-top">
          <div>
            <p className="eyebrow">A journey made yours</p>
            <h2 id="trip-planner-title">
              {requestResult ? "Request received" : "Plan your trip"}
            </h2>
          </div>
          <button
            aria-label="Close trip planner"
            className="trip-planner-close"
            disabled={submitting}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        {requestResult ? (
          <div className="trip-success">
            <span aria-hidden="true" className="trip-success-icon">✓</span>
            <p className="eyebrow">Thank you, {form.fullName.trim()}</p>
            <h3>Your travel request is with us.</h3>
            <p>{requestResult.message}</p>
            <p className="trip-payment-note">
              Your 25% deposit of {formatPrice(requestResult.request.deposit_amount)}
              {" "}is pending. No payment has been taken.
            </p>
            <button className="button button-dark" onClick={onClose} type="button">
              Close
            </button>
          </div>
        ) : (
          <>
            <div aria-label={`Step ${step + 1} of ${steps.length}`} className="trip-progress">
              <div className="trip-progress-track">
                <span style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
              </div>
              <div className="trip-step-label">
                <span>Step {step + 1} of {steps.length}</span>
                <span>{steps[step]}</span>
              </div>
            </div>

            <form className="trip-planner-form" onSubmit={submitRequest}>
              {step === 0 && (
                <section className="trip-step-content">
                  <p className="trip-step-intro">First, how can we reach you?</p>
                  <label>
                    Full name
                    <input
                      autoComplete="name"
                      onChange={(event) => updateForm("fullName", event.target.value)}
                      required
                      value={form.fullName}
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      autoComplete="tel"
                      onChange={(event) => updateForm("phone", event.target.value)}
                      required
                      type="tel"
                      value={form.phone}
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      autoComplete="email"
                      onChange={(event) => updateForm("email", event.target.value)}
                      required
                      type="email"
                      value={form.email}
                    />
                  </label>
                </section>
              )}

              {step === 1 && (
                <section className="trip-step-content">
                  <p className="trip-step-intro">
                    {packages.length > 0
                      ? "Choose an available custom package."
                      : "Choose the destination that calls to you."}
                  </p>
                  <div className="trip-destination-list">
                    {packages.length > 0 && packages.map((packageOption) => (
                      <label
                        className={`trip-destination-option${form.packageId === String(packageOption.id) ? " is-selected" : ""}`}
                        key={packageOption.id}
                      >
                        <input
                          checked={form.packageId === String(packageOption.id)}
                          name="trip-option"
                          onChange={() => {
                            updateForm("packageId", String(packageOption.id));
                            setForm((current) => ({ ...current, destinationId: "" }));
                          }}
                          type="radio"
                        />
                        {packageOption.image && (
                          <img alt="" loading="lazy" src={packageOption.image} />
                        )}
                        <span className="trip-destination-copy">
                          <strong>{packageOption.name}</strong>
                          <span>
                            {packageOption.destinations.map((item) => `${item.city}, ${item.name}`).join(" · ")}
                          </span>
                          <span>{packageOption.days} days</span>
                        </span>
                        <strong className="trip-destination-price">{formatPrice(packageOption.price)}</strong>
                      </label>
                    ))}
                    {packages.length === 0 && destinations.map((destination) => (
                      <label
                        className={`trip-destination-option${form.destinationId === String(destination.id) ? " is-selected" : ""}`}
                        key={destination.id}
                      >
                        <input
                          checked={form.destinationId === String(destination.id)}
                          name="trip-option"
                          onChange={() => {
                            updateForm("destinationId", String(destination.id));
                            setForm((current) => ({ ...current, packageId: "" }));
                          }}
                          type="radio"
                        />
                        <img alt="" loading="lazy" src={destination.image} />
                        <span className="trip-destination-copy">
                          <strong>{destination.city}, {destination.name}</strong>
                          <span>{destination.days} days</span>
                        </span>
                        <strong className="trip-destination-price">{formatPrice(destination.price)}</strong>
                      </label>
                    ))}
                    {packages.length === 0 && destinations.length === 0 && (
                      <p className="trip-inline-note">
                        No destinations are available yet. Please check back soon.
                      </p>
                    )}
                  </div>
                  <div className="trip-field-row">
                    <label>
                      Preferred date
                      <input
                        min={minimumDate}
                        onChange={(event) => updateForm("preferredDate", event.target.value)}
                        required
                        type="date"
                        value={form.preferredDate}
                      />
                    </label>
                    <label>
                      Travellers
                      <input
                        min="1"
                        max="30"
                        onChange={(event) => updateForm("travelers", event.target.value)}
                        required
                        type="number"
                        value={form.travelers}
                      />
                    </label>
                  </div>
                  <p className="trip-inline-note">
                    Prices are subject to availability and may change.
                  </p>
                </section>
              )}

              {step === 2 && (
                <section className="trip-step-content">
                  <p className="trip-step-intro">Every package includes the essentials.</p>
                  {(selectedPackage?.itinerary_summary || selectedDestination?.description) && (
                    <p className="trip-inline-note">
                      {selectedPackage?.itinerary_summary || selectedDestination?.description}
                    </p>
                  )}
                  <ul className="trip-included-list">
                    {(selectedPackage?.inclusions ?? includedItems).map((item) => (
                      <li key={item}><span aria-hidden="true">✓</span>{item}</li>
                    ))}
                  </ul>
                  <p className="trip-inline-note">
                    Your final itinerary and inclusions will be confirmed with your travel advisor.
                  </p>
                </section>
              )}

              {step === 3 && (
                <section className="trip-step-content">
                  <p className="trip-step-intro">Make your journey even more effortless.</p>
                  <div className="trip-addon-list">
                    {addOnOptions.map((addon) => (
                      <label className="trip-addon-option" key={addon}>
                        <input
                          checked={form.addons.includes(addon)}
                          onChange={() => toggleAddon(addon)}
                          type="checkbox"
                        />
                        <span>{addon}</span>
                      </label>
                    ))}
                  </div>
                  <p className="trip-inline-note">
                    Add-on prices are quoted separately and are not included in the deposit estimate.
                  </p>
                </section>
              )}

              {step === 4 && (
                <section className="trip-step-content">
                  <p className="trip-step-intro">Review your trip and deposit.</p>
                  <div className="trip-review">
                    <div>
                      <span>{selectedPackage ? "Package" : "Destination"}</span>
                      <strong>
                        {selectedPackage
                          ? selectedPackage.name
                          : `${selectedDestination?.city}, ${selectedDestination?.name}`}
                      </strong>
                    </div>
                    {selectedPackage && (
                      <div>
                        <span>Destinations</span>
                        <strong>
                          {selectedPackage.destinations
                            .map((item) => `${item.city}, ${item.name}`)
                            .join(" · ")}
                        </strong>
                      </div>
                    )}
                    <div><span>Preferred date</span><strong>{form.preferredDate}</strong></div>
                    <div><span>Travellers</span><strong>{form.travelers}</strong></div>
                    <div><span>Package estimate</span><strong>{formatPrice(packageTotal)}</strong></div>
                    <div className="trip-review-deposit"><span>25% deposit</span><strong>{formatPrice(depositDue)}</strong></div>
                  </div>
                  <p className="trip-payment-note">
                    Payment processing is not enabled yet. Submitting records your request and deposit due; no charge will be made.
                  </p>
                </section>
              )}

              {error && <p className="trip-form-error" role="alert">{error}</p>}

              <div className="trip-form-actions">
                {step > 0 && (
                  <button
                    className="trip-back-button"
                    onClick={() => {
                      setError("");
                      setStep((current) => current - 1);
                    }}
                    type="button"
                  >
                    Back
                  </button>
                )}
                {step < steps.length - 1 ? (
                  <button className="button button-dark" onClick={continueToNextStep} type="button">
                    Continue <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <button className="button button-dark" disabled={submitting} type="submit">
                    {submitting ? "Sending…" : "Submit trip request"}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}

export default TripPlanner;
