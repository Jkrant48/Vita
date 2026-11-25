import { useCallback, useEffect, useState } from "react";
import DestinationCard from "./components/destinationCard.jsx";
import Footer from "./components/Footer.jsx";
import Hero from "./components/hero.jsx";
import ManagementView from "./components/ManagementView.jsx";
import PackageCard from "./components/PackageCard.jsx";
import TripPlanner from "./components/TripPlanner.jsx";
import { apiRequest } from "./api.js";

const featuredDestinations = [
  {
    id: "amalfi-coast",
    name: "Italy",
    city: "Amalfi Coast",
    days: 7,
    price: "2,450",
    image:
      "https://images.unsplash.com/photo-1533587851505-d119e13fa0d7?auto=format&fit=crop&w=900&q=85",
    description: "Sun-drenched villages and the slow rhythm of the sea.",
  },
  {
    id: "kyoto",
    name: "Japan",
    city: "Kyoto",
    days: 9,
    price: "3,180",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=85",
    description: "Quiet temples, leafy lanes, and a taste of old Japan.",
  },
  {
    id: "santorini",
    name: "Greece",
    city: "Santorini",
    days: 6,
    price: "2,090",
    image:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=900&q=85",
    description: "Aegean blue, whitewashed stays, and golden-hour views.",
  },
  {
    id: "bali",
    name: "Indonesia",
    city: "Bali",
    days: 8,
    price: "1,860",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=85",
    description: "A restorative escape among rice terraces and the sea.",
  },
];

const moments = [
  {
    image:
      "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=85",
    alt: "Colorful seaside villages along the Italian coast",
    className: "moment-tall",
  },
  {
    image:
      "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=85",
    alt: "Palm trees and tropical water in Bali",
    className: "",
  },
  {
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85",
    alt: "Mountain landscape at sunset",
    className: "",
  },
  {
    image:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=900&q=85",
    alt: "Tokyo street glowing at night",
    className: "",
  },
  {
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=85",
    alt: "A peaceful lake nestled in the mountains",
    className: "",
  },
];

function App() {
  const [destinations, setDestinations] = useState(featuredDestinations);
  const [packages, setPackages] = useState([]);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [initialPackageId, setInitialPackageId] = useState("");
  const [backendNotice, setBackendNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      apiRequest("/api/destinations"),
      apiRequest("/api/packages"),
    ]).then(([destinationResult, packageResult]) => {
      if (!active) return;
      const failures = [];

      if (destinationResult.status === "fulfilled") {
        setDestinations(destinationResult.value);
      } else {
        failures.push("destinations");
      }

      if (packageResult.status === "fulfilled") {
        setPackages(packageResult.value);
      } else {
        failures.push("packages");
      }

      setBackendNotice(
        failures.length
          ? `Unable to load ${failures.join(" and ")} from the database.`
          : "",
      );
    });

    return () => {
      active = false;
    };
  }, []);

  const openPlanner = useCallback((packageId) => {
    setInitialPackageId(typeof packageId === "string" ? packageId : "");
    setPlannerOpen(true);
  }, []);
  const closePlanner = useCallback(() => setPlannerOpen(false), []);

  if (window.location.pathname === "/admin") {
    return <ManagementView />;
  }

  return (
    <>
      <Hero onPlanTrip={openPlanner} />

      <main>
        <section className="destinations section-wrap" id="destinations">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A little inspiration</p>
              <h2>Somewhere wonderful<br />is waiting.</h2>
            </div>
            <a className="text-link" href="#plan">
              Explore all destinations <span aria-hidden="true">↗</span>
            </a>
          </div>
          {backendNotice && <p className="backend-notice" role="status">{backendNotice}</p>}
          <div className="destination-grid">
            {destinations.map((destination) => (
              <DestinationCard
                destination={destination}
                key={`${destination.city}-${destination.name}`}
              />
            ))}
          </div>
        </section>

        <section className="packages-section section-wrap" id="packages">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Made by our travel team</p>
              <h2>Thoughtful trips,<br />beautifully put together.</h2>
            </div>
          </div>
          {packages.length > 0 ? (
            <div className="packages-grid">
              {packages.map((packageOption) => (
                <PackageCard
                  key={packageOption.id}
                  onPlanTrip={openPlanner}
                  packageOption={packageOption}
                />
              ))}
            </div>
          ) : (
            <p className="packages-empty">No packages available at the moment</p>
          )}
        </section>

        <section className="package-banner" id="holiday_packages">
          <div className="package-image" role="img" aria-label="A traveler looking out across the mountains" />
          <div className="package-content">
            <p className="eyebrow">Thoughtfully, all together</p>
            <h2>All the details.<br />None of the stress.</h2>
            <p className="package-description">
              Consider every little thing taken care of. We bring the flight,
              the stay, and the unforgettable bits together in one seamless
              journey.
            </p>
            <div className="package-includes">
              <span><b>01</b> Flights</span>
              <span><b>02</b> Logistics</span>
              <span><b>03</b> Beautiful stays</span>
              <span><b>04</b> Local experiences</span>
            </div>
            <button className="button button-light" onClick={openPlanner} type="button">
              Find your kind of trip <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>

        <section className="moments-section section-wrap" id="about">
          <div className="section-heading moments-heading">
            <div>
              <p className="eyebrow">The world, well felt</p>
              <h2>Not just places.<br />The way they stay with you.</h2>
            </div>
            <p className="section-intro">
              Little moments, meaningful connections, and stories worth
              bringing home. This is what travel can feel like.
            </p>
          </div>
          <div className="moments-grid">
            {moments.map((moment) => (
              <img
                alt={moment.alt}
                className={moment.className}
                key={moment.image}
                loading="lazy"
                src={moment.image}
              />
            ))}
          </div>
          <div className="review-quote">
            <span className="quote-mark" aria-hidden="true">“</span>
            <blockquote>
              Every detail felt effortless, and every day gave us something
              we’ll talk about for years.
            </blockquote>
            <p>— Maya &amp; Oliver, travelers in Italy</p>
            <a className="text-link" href="#plan">Read their story <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <section className="closing-banner" id="plan">
          <div className="closing-content">
            <p className="eyebrow">Your next chapter starts here</p>
            <h2>Let’s go somewhere<br />that feels like you.</h2>
            <p>Tell us what you’re dreaming of. We’ll take it from there.</p>
            <button className="button button-dark" onClick={openPlanner} type="button">
              Plan my trip <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>
      </main>

      <Footer onPlanTrip={openPlanner} />
      <TripPlanner
        destinations={destinations}
        initialPackageId={initialPackageId}
        isOpen={plannerOpen}
        onClose={closePlanner}
        packages={packages}
      />
    </>
  );
}

export default App;
