import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api.js";

const emptyDestination = {
  name: "",
  city: "",
  days: "",
  price: "",
  image: "",
  description: "",
};

const emptyPackage = {
  name: "",
  description: "",
  itinerarySummary: "",
  days: "",
  price: "",
  inclusions: "Hotel, Logistics, Activities, Tour guide",
  destinationIds: [],
};

function ManagementView() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [destinationForm, setDestinationForm] = useState(emptyDestination);
  const [packageForm, setPackageForm] = useState(emptyPackage);
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [requests, setRequests] = useState([]);
  const [pageError, setPageError] = useState("");
  const [working, setWorking] = useState(false);

  const loadManagementData = useCallback(async () => {
    const [destinationData, packageData, requestData] = await Promise.all([
      apiRequest("/api/admin/destinations"),
      apiRequest("/api/admin/packages"),
      apiRequest("/api/admin/travel-requests"),
    ]);
    setDestinations(destinationData);
    setPackages(packageData);
    setRequests(requestData);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/api/admin/session")
      .then(async (result) => {
        if (!active) return;
        setAuthenticated(result.authenticated);
        if (result.authenticated) {
          try {
            await loadManagementData();
          } catch (error) {
            setPageError(error.message);
          }
        }
      })
      .catch((error) => {
        if (active) setPageError(error.message);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [loadManagementData]);

  async function handleLogin(event) {
    event.preventDefault();
    setWorking(true);
    setLoginError("");
    try {
      await apiRequest("/api/admin/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      setAuthenticated(true);
      setPageError("");
      try {
        await loadManagementData();
      } catch (error) {
        setPageError(error.message);
      }
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleAddDestination(event) {
    event.preventDefault();
    setWorking(true);
    setPageError("");
    try {
      const destination = await apiRequest("/api/admin/destinations", {
        method: "POST",
        body: JSON.stringify(destinationForm),
      });
      setDestinations((current) =>
        [...current, destination].sort((a, b) => a.city.localeCompare(b.city)),
      );
      setDestinationForm(emptyDestination);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleDestinationImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setWorking(true);
    setPageError("");
    try {
      const { imageUrl } = await apiRequest("/api/admin/destinations/image", {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      setDestinationForm((current) => ({ ...current, image: imageUrl }));
    } catch (error) {
      setPageError(error.message);
    } finally {
      setWorking(false);
      event.target.value = "";
    }
  }

  async function handleAddPackage(event) {
    event.preventDefault();
    setWorking(true);
    setPageError("");
    try {
      await apiRequest("/api/admin/packages", {
        method: "POST",
        body: JSON.stringify({
          ...packageForm,
          inclusions: packageForm.inclusions
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        }),
      });
      setPackageForm(emptyPackage);
      await loadManagementData();
    } catch (error) {
      setPageError(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleDeletePackage(packageOption) {
    if (!window.confirm(`Delete "${packageOption.name}"?`)) return;
    setPageError("");
    try {
      await apiRequest(`/api/admin/packages/${encodeURIComponent(packageOption.id)}`, {
        method: "DELETE",
      });
      setPackages((current) =>
        current.filter((item) => item.id !== packageOption.id),
      );
    } catch (error) {
      setPageError(error.message);
    }
  }

  function togglePackageDestination(destinationId) {
    setPackageForm((current) => ({
      ...current,
      destinationIds: current.destinationIds.includes(destinationId)
        ? current.destinationIds.filter((id) => id !== destinationId)
        : [...current.destinationIds, destinationId],
    }));
  }

  async function handleDeleteDestination(destination) {
    if (!window.confirm(`Delete ${destination.city}, ${destination.name}?`)) return;
    setPageError("");
    try {
      await apiRequest(`/api/admin/destinations/${encodeURIComponent(destination.id)}`, {
        method: "DELETE",
      });
      setDestinations((current) =>
        current.filter((item) => item.id !== destination.id),
      );
    } catch (error) {
      setPageError(error.message);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest("/api/admin/logout", { method: "POST" });
      setAuthenticated(false);
      setCredentials({ username: "", password: "" });
      setRequests([]);
    } catch (error) {
      setPageError(error.message);
    }
  }

  if (checkingSession) {
    return <main className="management-shell"><p>Checking admin session…</p></main>;
  }

  if (!authenticated) {
    return (
      <main className="management-shell management-login">
        <a className="management-home-link" href="/">← Back to Vita Terra</a>
        <p className="eyebrow">Vita Terra</p>
        <h1>Management login</h1>
        <p>Sign in to manage destinations and travel requests.</p>
        <form className="management-form" onSubmit={handleLogin}>
          <label>
            Username
            <input
              autoComplete="username"
              onChange={(event) => setCredentials((current) => ({
                ...current,
                username: event.target.value,
              }))}
              required
              value={credentials.username}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              onChange={(event) => setCredentials((current) => ({
                ...current,
                password: event.target.value,
              }))}
              required
              type="password"
              value={credentials.password}
            />
          </label>
          {pageError && <p className="trip-form-error" role="alert">{pageError}</p>}
          {loginError && <p className="trip-form-error" role="alert">{loginError}</p>}
          <button className="button button-dark" disabled={working} type="submit">
            {working ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="management-shell">
      <header className="management-header">
        <div>
          <a className="management-home-link" href="/">← Vita Terra</a>
          <p className="eyebrow">Management</p>
          <h1>Travel dashboard</h1>
        </div>
        <button className="trip-back-button" onClick={handleLogout} type="button">Sign out</button>
      </header>
      {pageError && <p className="management-error" role="alert">{pageError}</p>}

      <section className="management-section">
        <h2>Destinations</h2>
        <form className="management-destination-form" onSubmit={handleAddDestination}>
          <label>Country<input onChange={(event) => setDestinationForm((current) => ({ ...current, name: event.target.value }))} required value={destinationForm.name} /></label>
          <label>City<input onChange={(event) => setDestinationForm((current) => ({ ...current, city: event.target.value }))} required value={destinationForm.city} /></label>
          <label>Days<input min="1" onChange={(event) => setDestinationForm((current) => ({ ...current, days: event.target.value }))} required type="number" value={destinationForm.days} /></label>
          <label>Price (USD)<input min="1" onChange={(event) => setDestinationForm((current) => ({ ...current, price: event.target.value }))} required type="number" value={destinationForm.price} /></label>
          <label className="management-wide-field">
            Upload image (JPEG, PNG, WebP; max 5 MB)
            <input
              accept="image/jpeg,image/png,image/webp"
              disabled={working}
              onChange={handleDestinationImageUpload}
              type="file"
            />
            {working && <span>Uploading image…</span>}
          </label>
          <label className="management-wide-field">Image URL<input onChange={(event) => setDestinationForm((current) => ({ ...current, image: event.target.value }))} required type="url" value={destinationForm.image} /></label>
          <label className="management-wide-field">Description<textarea onChange={(event) => setDestinationForm((current) => ({ ...current, description: event.target.value }))} maxLength="500" rows="2" value={destinationForm.description} /></label>
          <button className="button button-dark" disabled={working} type="submit">Add destination</button>
        </form>
        <div className="management-destination-list">
          {destinations.map((destination) => (
            <article className="management-destination" key={destination.id}>
              <img alt="" src={destination.image} />
              <div>
                <strong>{destination.city}, {destination.name}</strong>
                <span>{destination.days} days · ${Number(destination.price).toLocaleString("en-US")}</span>
              </div>
              <button
                aria-label={`Delete ${destination.city}, ${destination.name}`}
                className="management-delete"
                onClick={() => handleDeleteDestination(destination)}
                type="button"
              >
                Delete
              </button>
            </article>
          ))}
          {destinations.length === 0 && !pageError && <p>No destinations have been added.</p>}
        </div>
      </section>

      <section className="management-section">
        <h2>Packages</h2>
        <form className="management-package-form" onSubmit={handleAddPackage}>
          <label>
            Package name
            <input
              maxLength="120"
              onChange={(event) => setPackageForm((current) => ({ ...current, name: event.target.value }))}
              required
              value={packageForm.name}
            />
          </label>
          <label>
            Duration (days)
            <input
              max="365"
              min="1"
              onChange={(event) => setPackageForm((current) => ({ ...current, days: event.target.value }))}
              required
              type="number"
              value={packageForm.days}
            />
          </label>
          <label>
            Price per traveller (USD)
            <input
              min="1"
              onChange={(event) => setPackageForm((current) => ({ ...current, price: event.target.value }))}
              required
              type="number"
              value={packageForm.price}
            />
          </label>
          <label className="management-wide-field">
            Package description
            <textarea
              maxLength="1000"
              onChange={(event) => setPackageForm((current) => ({ ...current, description: event.target.value }))}
              rows="2"
              value={packageForm.description}
            />
          </label>
          <label className="management-wide-field">
            Itinerary summary
            <textarea
              maxLength="2000"
              onChange={(event) => setPackageForm((current) => ({ ...current, itinerarySummary: event.target.value }))}
              rows="3"
              value={packageForm.itinerarySummary}
            />
          </label>
          <label className="management-wide-field">
            Inclusions (comma separated)
            <input
              onChange={(event) => setPackageForm((current) => ({ ...current, inclusions: event.target.value }))}
              value={packageForm.inclusions}
            />
          </label>
          <fieldset className="management-destination-picker">
            <legend>Countries and cities included</legend>
            {destinations.map((destination) => (
              <label key={destination.id}>
                <input
                  checked={packageForm.destinationIds.includes(destination.id)}
                  onChange={() => togglePackageDestination(destination.id)}
                  type="checkbox"
                />
                {destination.city}, {destination.name}
              </label>
            ))}
            {destinations.length === 0 && <p>Add destinations before creating a package.</p>}
          </fieldset>
          <button
            className="button button-dark"
            disabled={working || destinations.length === 0}
            type="submit"
          >
            Add package
          </button>
        </form>

        <div className="management-package-list">
          {packages.map((packageOption) => (
            <article className="management-package" key={packageOption.id}>
              {packageOption.image && <img alt="" src={packageOption.image} />}
              <div>
                <strong>{packageOption.name}</strong>
                <span>
                  {packageOption.destinations
                    .map((destination) => `${destination.city}, ${destination.name}`)
                    .join(" · ")}
                </span>
                <span>
                  {packageOption.days} days · ${Number(packageOption.price).toLocaleString("en-US")} per traveller
                </span>
              </div>
              <button
                aria-label={`Delete ${packageOption.name}`}
                className="management-delete"
                onClick={() => handleDeletePackage(packageOption)}
                type="button"
              >
                Delete
              </button>
            </article>
          ))}
          {packages.length === 0 && !pageError && <p>No packages have been added.</p>}
        </div>
      </section>

      <section className="management-section">
        <h2>Travel requests <span>{requests.length}</span></h2>
        {requests.length === 0 ? (
          !pageError && <p>No travel requests yet.</p>
        ) : (
          <div className="management-request-list">
            {requests.map((request) => (
              <article className="management-request" key={request.id}>
                <div className="management-request-heading">
                  <div>
                    <strong>{request.full_name}</strong>
                    <span>
                      {request.package_name}
                      {request.destination_city
                        ? ` · ${request.destination_city}, ${request.destination_name}`
                        : ""}
                    </span>
                  </div>
                  <span className="management-request-status">{request.status}</span>
                </div>
                <div className="management-request-details">
                  <span><b>Email</b> {request.email}</span>
                  <span><b>Phone</b> {request.phone}</span>
                  <span><b>Travel date</b> {request.travel_date}</span>
                  <span><b>Travellers</b> {request.travelers}</span>
                  <span><b>Package total</b> ${Number(request.package_price).toLocaleString("en-US")}</span>
                  <span><b>25% deposit</b> ${Number(request.deposit_amount).toLocaleString("en-US")} ({request.deposit_status})</span>
                </div>
                <p>Add-ons: {request.addons?.length ? request.addons.join(", ") : "None"}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default ManagementView;
