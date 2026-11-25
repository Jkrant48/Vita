import logo from "../assets/vitaterra-nobg.png";

function Footer({ onPlanTrip }) {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-main">
        <div className="footer-brand">
          <a aria-label="Vita Terra home" className="brand" href="#home">
            <img
              alt=""
              aria-hidden="true"
              className="brand-logo"
              src={logo}
            />
          </a>
          <p>Meaningful journeys to the world’s most captivating places.</p>
          <div aria-label="Social media" className="social-links">
            <a aria-label="Instagram" href="https://www.instagram.com/">
              <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="18" cy="6" r="1" className="social-fill" /></svg>
            </a>
            <a aria-label="Pinterest" href="https://www.pinterest.com/">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-3.3 17.4c0-.7 0-1.6.2-2.4l1.2-5.2s-.3-.6-.3-1.4c0-1.3.8-2.3 1.8-2.3.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.4-.3 1 .5 1.8 1.5 1.8 1.8 0 3.2-1.9 3.2-4.7 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.6 2.1-4.6 4.3 0 .9.3 1.9.8 2.4.1.1.1.2.1.4l-.3 1c-.1.3-.2.4-.5.3-1.3-.6-2-2.3-2-3.8 0-3.1 2.2-6 6.4-6 3.4 0 6 2.4 6 5.6 0 3.3-2.1 6.1-5 6.1-1 0-2-.6-2.4-1.2l-.7 2.5c-.2.9-.9 1.9-1.3 2.6A9 9 0 1 0 12 3Z" /></svg>
            </a>
            <a aria-label="Facebook" href="https://www.facebook.com/">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 8h3V4.5c-.5-.1-2.1-.2-3.7-.2-3.2 0-5.4 1.9-5.4 5.5V13H4.5v4h3.4v7h4.2v-7h3.5l.6-4h-4.1V10c0-1.2.3-2 1.9-2Z" /></svg>
            </a>
          </div>
        </div>
        <nav aria-label="Footer navigation" className="footer-nav">
          <div className="footer-links">
            <h4>Discover</h4>
            <a href="#destinations">Destinations</a>
            <a href="#holiday_packages">Our approach</a>
            <a href="#about">Travel stories</a>
          </div>
          <div className="footer-links">
            <h4>Say hello</h4>
            <button className="footer-plan-link" onClick={onPlanTrip} type="button">Plan a journey</button>
            <a href="mailto:hello@vitaterra.travel">Get in touch</a>
            <a href="#contact">Instagram</a>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <p>© 2026 Vita Terra. All rights reserved.</p>
        <p>Made for the love of getting lost.</p>
        <a href="/admin">Management</a>
      </div>
    </footer>
  );
}

export default Footer;
