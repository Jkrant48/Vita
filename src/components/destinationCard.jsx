function DestinationCard({ destination }) {
  const formattedPrice = new Intl.NumberFormat("en-US").format(
    Number(String(destination.price).replace(/,/g, "")),
  );

  return (
    <article className="destination-card">
      <a aria-label={`Explore ${destination.city}, ${destination.name}`} className="destination-image-link" href="#plan">
        <img alt={`${destination.city}, ${destination.name}`} loading="lazy" src={destination.image} />
        <span className="card-arrow" aria-hidden="true">↗</span>
      </a>
      <div className="destination-details">
        <div className="destination-title">
          <div>
            <p className="destination-country">{destination.name}</p>
            <h3>{destination.city}</h3>
          </div>
          <p className="destination-price"><span>from</span> ${formattedPrice}</p>
        </div>
        <p className="destination-description">{destination.description}</p>
        <p className="destination-days">{destination.days} days <span aria-hidden="true">·</span> Curated escape</p>
      </div>
    </article>
  );
}

export default DestinationCard;
