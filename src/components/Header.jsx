import { useState } from "react";
import logo from "../assets/vitaterra-nobg.png";

function Header({ onPlanTrip }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <a
        aria-label="Vita Terra home"
        className="brand"
        href="/"
        onClick={closeMenu}
      >
        <img
          alt=""
          aria-hidden="true"
          className="brand-logo"
          src={logo}
        />
      </a>
      <button
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        type="button"
      >
        <span />
        <span />
      </button>
      <nav
        aria-label="Main navigation"
        className={menuOpen ? "main-nav is-open" : "main-nav"}
      >
        <ul onClick={closeMenu}>
          <li>
            <a href="#destinations">Destinations</a>
          </li>
          <li>
            <a href="#packages">Packages</a>
          </li>
          <li>
            <a href="#holiday_packages">Our approach</a>
          </li>
          <li>
            <a href="#about">Travel stories</a>
          </li>
        </ul>
      </nav>
      <button className="header-cta" onClick={onPlanTrip} type="button">
        Plan your trip <span aria-hidden="true">↗</span>
      </button>
    </header>
  );
}

export default Header;
