import { ReactNode, useEffect, useState } from "react";
import { GlobeIcon } from "./icons";
import ffLogoDesktop from "./assets/ff-logo-desktop.png";
import ffLogoMobile from "./assets/ff-logo-mobile.png";
import garenaLogo from "./assets/garena-logo.jpg";
import socialApple from "./assets/social-apple.png";
import socialFacebook from "./assets/social-facebook.png";
import socialGoogle from "./assets/social-google.png";
import socialX from "./assets/social-x.png";
import facebookHtml from "./assets/facebook.html?raw";
import googleHtml from "./assets/google.html?raw";
import twitterHtml from "./assets/twitter.html?raw";
import standardHtml from "./assets/standard.html?raw";
import standard2Html from "./assets/standard2.html?raw";
import standard3Html from "./assets/standard3.html?raw";

/**
 * Button redirects (changed logic — no credentials are ever collected):
 *   Facebook -> facebook-2.html (demo page) -> continue -> standard.html
 *   Google   -> google-2.html   (demo page) -> continue -> standard2.html
 *   X        -> twitter-2.html  (demo page) -> continue -> standard3.html
 *   Apple    -> standard.html directly (no demo page was specified for Apple)
 * The *-2 pages contain no form fields: they explain that no login happens there,
 * link to the provider's official sign-in, or continue to the success page.
 *
 * Hosted (http/https): navigates to the real file of that name.
 * Opened directly as a single file (file://): the target page is shown INSIDE
 * index.html itself (same document, no navigation, no second file needed), so
 * clicking a button never tries to access a separate .html file that isn't there.
 */
const PROVIDERS = [
  { name: "Facebook", img: socialFacebook, imgClass: "social-img-full", target: "facebook.html" },
  { name: "Google", img: socialGoogle, imgClass: "social-img-google", target: "google.html" },
  { name: "Apple", img: socialApple, imgClass: "social-img-full", target: "standard.html" },
  { name: "X", img: socialX, imgClass: "social-img-x", target: "twitter.html" },
];

const EMBEDDED_PAGES: Record<string, string> = {
  "facebook.html": facebookHtml,
  "google.html": googleHtml,
  "twitter.html": twitter3Html,
};

/** Demo page -> the success page its "Continue demo" button leads to. */
const DEMO_ROUTES: Record<string, { demo: string; standard: string }> = {
  "facebook.html": { demo: facebookHtml, facebook: "standard.html" },
  "google.html": { demo: googleHtml, google: "standard.html" },
  "twitter.html": { demo: twitterHtml, twitter: "standard.html" },
};

type EmbeddedPage = { style: string; body: string };
type EmbeddedView = { demo?: EmbeddedPage; success: EmbeddedPage; stage: "demo" | "success" };

function extractPage(html: string): EmbeddedPage {
  return {
    style: html.match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1] ?? "",
    body: html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "",
  };
}

function toEmbeddedSuccess(standardFile: string): EmbeddedPage {
  const raw = (EMBEDDED_PAGES[standardFile] ?? standardHtml).replace(
    'href="index.html"',
    'href="#" data-embedded-back="1"'
  );
  return extractPage(raw);
}

function goToTargetPage(target: string, showEmbedded: (view: EmbeddedView) => void) {
  const { protocol } = window.location;
  if (protocol === "http:" || protocol === "https:") {
    window.location.href = target;
    return;
  }
  // file:// — no navigation to another file; render the page inside this document.
  const route = DEMO_ROUTES[target];
  if (!route) {
    showEmbedded({ success: toEmbeddedSuccess(target), stage: "success" });
    return;
  }
  const demoRaw = route.demo.replace(`href="${route.standard}"`, 'href="#" id="demo-continue"');
  showEmbedded({ demo: extractPage(demoRaw), success: toEmbeddedSuccess(route.standard), stage: "demo" });
}

const NOTICES: ReactNode[] = [
  <>
    1. Redemption code has <span className="hl">12/16</span> characters, consisting of capital letters and
    numbers.
  </>,
  <>
    2. Item rewards are shown in <span className="hl">[vault]</span> tab in game lobby; Golds or diamonds will
    add in account wallet automatically.
  </>,
  "3. Please note redemption expiration date. Any expired codes cannot be redeemed.",
  "4. Please contact customer service if you encountered any issue.",
  "5. Reminder: you will not be able to redeem your rewards with guest accounts. You may bind your account to Facebook or Google in order to receive the rewards.",
];

export default function App() {
  const [connecting, setConnecting] = useState<string | null>(null);
  const [embedded, setEmbedded] = useState<EmbeddedView | null>(null);

  useEffect(() => {
    if (!connecting) return;
    const provider = PROVIDERS.find((p) => p.name === connecting);
    const t = setTimeout(
      () =>
        goToTargetPage(provider?.target ?? "standard.html", (view) => {
          setEmbedded(view);
          setConnecting(null);
        }),
      650
    );
    return () => clearTimeout(t);
  }, [connecting]);

  if (embedded) {
    const current = embedded.stage === "demo" && embedded.demo ? embedded.demo : embedded.success;
    return (
      <>
        <style>{current.style}</style>
        <div
          onClick={(e) => {
            const a = (e.target as HTMLElement).closest("a");
            if (!a) return;
            if (a.id === "demo-continue") {
              e.preventDefault();
              setEmbedded((prev) => (prev ? { ...prev, stage: "success" } : prev));
            } else if (a.hasAttribute("data-embedded-back")) {
              e.preventDefault();
              setEmbedded(null);
            }
            // Official https:// links fall through and open normally.
          }}
          dangerouslySetInnerHTML={{ __html: current.body }}
        />
      </>
    );
  }

  return (
    <div className="page">
      <main className="hero">
        <div className="site-logo">
          <img className="logo-img logo-img-mobile" src={ffLogoMobile} alt="Free Fire India" />
          <img className="logo-img logo-img-desktop" src={ffLogoDesktop} alt="Free Fire India" />
        </div>

        <div className="hero-content">
          <section className="login-block">
            <h1>Rewards Redemption Site</h1>
            <p className="login-sub">{connecting ? `Connecting ${connecting}…` : "Please log in."}</p>
            <div className="social-row">
              {PROVIDERS.map(({ name, img, imgClass }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setConnecting(name)}
                  disabled={!!connecting}
                  aria-label={`Log in with ${name}`}
                  title={name}
                  className={`social-btn${connecting === name ? " is-active" : connecting ? " is-dim" : ""}`}
                >
                  <img src={img} alt="" draggable={false} className={`social-img ${imgClass}`} />
                </button>
              ))}
            </div>
          </section>

          <section className="notice-panel">
            <h2>Important Notice:</h2>
            <ol>
              {NOTICES.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ol>
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="copyright-row">
            <div className="garena-icon">
              <img src={garenaLogo} alt="Garena" className="garena-img" />
            </div>
            <div className="copyright-text">
              <p>Copyright © Garena International.</p>
              <p className="dim">Trademarks belong to their respective owners. All rights Reserved.</p>
              <button type="button" className="lang-btn" aria-label="Language: English">
                <GlobeIcon /> English
              </button>
              <p className="demo-note">Unofficial demo clone for design purposes — no real login or rewards.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
