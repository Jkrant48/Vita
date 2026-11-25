function PackageCard({ packageOption, onPlanTrip }) {
  const formattedPrice = new Intl.NumberFormat("en-US").format(
    Number(String(packageOption.price).replace(/,/g, "")),
  );
  const destinationLabels = packageOption.destinations
    .map((destination) => `${destination.city}, ${destination.name}`)
    .join(" · ");

  return (
    <article className="package-card">
      {packageOption.image && (
        <img
          alt={destinationLabels}
          className="package-card-image"
          loading="lazy"
          src={packageOption.image}
        />
      )}
      <div className="package-card-content">
        <p className="eyebrow">A curated journey</p>
        <h3>{packageOption.name}</h3>
        <p className="package-card-destinations">{destinationLabels}</p>
        <p className="package-card-description">
          {packageOption.itinerary_summary || packageOption.description}
        </p>
        <div className="package-card-meta">
          <span>{packageOption.days} days</span>
          <strong>From ${formattedPrice}</strong>
        </div>
        <button
          className="button button-dark"
          onClick={() => onPlanTrip(packageOption.id)}
          type="button"
        >
          Choose package <span aria-hidden="true">↗</span>
        </button>
      </div>
    </article>
  );
}

export default PackageCard;
