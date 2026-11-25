import Header from "./Header.jsx";

function Hero({ onPlanTrip }) {
  return (
    <section className="hero" id="home">
      <Header onPlanTrip={onPlanTrip} />
      <div className="hero-content">
        <p className="hero-kicker"><span /> Travel, with intention</p>
        <h1>Go where<br />you <em>feel</em> most alive.</h1>
        <p className="hero-copy">
          Thoughtful journeys, made just for you.<br />
          Find your way to somewhere unforgettable.
        </p>
        <div className="hero-actions">
          <a className="button button-light" href="#destinations">Explore journeys <span aria-hidden="true">↗</span></a>
          <a className="hero-text-link" href="#about"><span className="play-icon" aria-hidden="true">▶</span> See what makes us different</a>
        </div>
      </div>
      <div className="hero-bottom">
        <span>Curated with care. Remembered forever.</span>
        <a href="#destinations">Scroll to explore <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}

export default Hero;