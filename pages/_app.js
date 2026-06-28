import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import Head from "next/head";
import SubscribeForm from "../components/SubscribeForm";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
);

const elementsOptions = {
  fonts: [
    {
      cssSrc:
        "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap",
    },
  ],
  appearance: {
    theme: "none",
    variables: {
      fontFamily: '"Montserrat", sans-serif',
      fontSize: "16px",
      colorText: "#0b5394",
      colorPlaceholder: "#5a82b0",
      colorBackground: "#ffffff",
      borderRadius: "8px",
    },
  },
};

export default function App() {
  return (
    <>
      <Head>
  <title>2 Group Classes / Monthly Membership</title>

  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0, minimum-scale=1, maximum-scale=1"
  />

  <link
    href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&display=swap"
    rel="stylesheet"
  />

  <link rel="icon" type="image/png" href="/favicon.png" />

  <script src="https://js.stripe.com/v3/"></script>

  {/* MOBILE BROWSER COLOR */}
  <meta name="theme-color" content="#00bbff" />
  <meta
    name="apple-mobile-web-app-status-bar-style"
    content="black-translucent"
  />
</Head>

      <div className="app-wrapper">
        <div className="blue-bar">
          <img src="/nnbd-logo.png" alt="Logo" className="logo" />
        </div>

        <div className="form-container-wrapper">
          <Elements stripe={stripePromise} options={elementsOptions}>
            <SubscribeForm />
          </Elements>
        </div>
      </div>

      <style jsx global>{`
        *,
        *::before,
        *::after {
          box-sizing: border-box;
        }

        html {
          font-size: 16px;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        body {
          margin: 0;
          padding: 0;
          width: 100%;
          min-height: 100%;
          font-family: "Montserrat", sans-serif;
          background: #fffceb;
          color: #0b5394;
        }

        .app-wrapper {
          width: 100%;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }

        /* BLUE BAR */
        .blue-bar {
          width: 100%;
          background: #49ABD7;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 2rem 0;
        }

        .logo {
          width: 120px;
          max-width: 20%;
          height: auto;
        }

        /* FORM WRAPPER */
        .form-container-wrapper {
          width: 100%;
          display: flex;
          justify-content: flex-start;
          align-items: center;
          padding: 2rem 1rem 0 1rem;
        }

        .form-container-wrapper :global(.form-container) {
          width: 100%;
          max-width: min(400px, 90%);
          padding: 2rem;
          padding-bottom: 2.8rem;
          border-radius: 1.125rem;
          background: #ffffff;
          box-shadow: 0 0.75rem 2rem rgba(0, 0, 0, 0.15);
          transition: max-width 0.3s ease;
          font-size: 1rem;
          color: #0b5394;
        }

        /* FORCE INPUT TEXT COLORS */
        .form-container-wrapper :global(input),
        .form-container-wrapper :global(textarea) {
          color: #0b5394;
        }

        /* FORCE PLACEHOLDER COLORS */
        .form-container-wrapper :global(input::placeholder),
        .form-container-wrapper :global(textarea::placeholder) {
          color: #5a82b0;
          opacity: 1;
        }

        /* RESET LIST STYLES (PURCHASE TERMS FIX) */
        .form-container-wrapper :global(ul) {
          margin: 0;
          padding-left: 18px;
        }

        .form-container-wrapper :global(li) {
          margin: 0;
        }

        /* FULL SCREEN DESKTOP */
        @media (min-width: 1441px) {
          .app-wrapper {
            flex-direction: row;
          }

          .blue-bar {
            flex: 1;
            min-height: 100vh;
            justify-content: flex-end;
            align-items: flex-start;
            padding: 4rem;
          }

          .logo {
            width: 20%;
            max-width: 160px;
          }

          .form-container-wrapper {
            flex: 1;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 4rem 2.5rem;
          }
        }

        /* NARROW DESKTOP */
        @media (min-width: 1201px) and (max-width: 1440px) {
          .app-wrapper {
            flex-direction: column;
            min-height: 100vh;
          }

          .blue-bar {
            width: 100%;
            padding: 3rem 0;
          }

          .form-container-wrapper {
            flex: 1;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 2rem 2.5rem 8rem 2.5rem;
          }
        }

        /* MEDIUM DESKTOPS */
        @media (max-width: 1200px) and (min-width: 481px) {
          .app-wrapper {
            flex-direction: column;
          }

          .form-container-wrapper {
            justify-content: center;
            align-items: center;
            padding: 2rem 2rem 8rem 2rem;
          }

          .form-container-wrapper :global(.form-container) {
            max-width: min(360px, 90%);
          }
        }

        /* MOBILE VIEW */
        @media (max-width: 480px) {
          .app-wrapper {
            height: auto;
          }

          .blue-bar {
            padding: 1.5rem 0;
          }

          .logo {
            width: 100px;
          }

          .form-container-wrapper {
            margin-top: 1rem;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            align-items: center;
            padding: 0 1rem
              calc(2rem + env(safe-area-inset-bottom)) 1rem;
          }

          .form-container-wrapper :global(.form-container) {
            padding: 1.5rem 1rem;
            border-radius: 0;
            box-shadow: none;
            background: transparent;
          }

          .form-container-wrapper :global(h1),
          .form-container-wrapper :global(h2),
          .form-container-wrapper :global(.form-title) {
            margin-top: 1rem;
            margin-bottom: 1rem;
          }

          .form-container-wrapper :global(.subscribe-button) {
            display: block;
            width: 100%;
            margin-bottom: 0;
          }
        }
      `}</style>
    </>
  );
}
