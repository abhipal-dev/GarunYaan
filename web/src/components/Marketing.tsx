import Link from 'next/link';
import { ArrowRight, Navigation, Route, Smartphone, Users, WifiOff, ShieldCheck } from 'lucide-react';
import { FleetDemo } from './FleetDemo';
import { PhotoHero, StorySlider } from './HomeSlides';
import { PublicSite } from './PublicSite';

const features = [
  [
    'Live positions',
    'Search by plate or model. Check when a phone last reported before you give a customer an update.',
  ],
  [
    'Route history',
    'Select a vehicle and fit its recorded route to the map to see the journey in context.',
  ],
  [
    'Android pairing',
    'Register a vehicle and enter its six-digit code in Beacon on the driver’s Android phone.',
  ],
  [
    'Driver handovers',
    'See the driver assigned to each tracker. Revoke phone access when a device changes hands.',
  ],
  [
    'Offline trips',
    'Beacon queues location points during coverage gaps and sends them when the connection returns.',
  ],
  [
    'Access and licenses',
    'Allocate vehicle capacity and give administrators access to the fleets they manage.',
  ],
];
const icons = [Navigation, Route, Smartphone, Users, WifiOff, ShieldCheck];
const photos = [
  'realtime-highway',
  'route-playback',
  'device-health',
  'driver-phone',
  'offline-highway',
  'geofence-depot',
];
const industries = [
  [
    'Logistics',
    'A loading bay opens early. Which truck can take it?',
    'Check the last reported position of each incoming vehicle. Compare GPS timestamps and call the driver if a fix is stale before reserving the bay.',
  ],
  [
    'Transportation',
    'Keep track of vehicles running different routes from the same depot.',
    'Filter the map by moving, stationary or stale GPS. Select a plate and use Fit route to see where that vehicle has travelled.',
  ],
  [
    'Delivery teams',
    'Answer a delivery enquiry while the driver stays focused on the road.',
    'Search by driver or plate to find the last fix. Check its time and accuracy before telling a customer where the van is.',
  ],
  [
    'School transport',
    'Follow the morning pickup and afternoon return as separate duty sessions.',
    'The driver starts Beacon before departure. The transport desk can check the bus location and see when the phone last reported.',
  ],
  [
    'Field teams',
    'Coordinate the next visit when technicians are working across town.',
    'Review each vehicle’s last reported position and phone battery. Staff can end their duty session when the working day is over.',
  ],
  [
    'Small businesses',
    'Put a single delivery van on the map with an Android phone you already have.',
    'Register the plate, pair Beacon and check the first location update. Add vehicles as your team grows and review available licenses in the dashboard.',
  ],
  [
    'Enterprise fleets',
    'Give regional teams access to the vehicles they manage.',
    'Allocate vehicle licenses to each fleet, set permissions for its operators and review which trackers still need phone pairing.',
  ],
];
const steps = [
  [
    'Register a vehicle',
    'Open Tracker Management, choose Add tracker and enter the registration number and model.',
    'Managing several fleets? Choose the correct owner before saving. The plate becomes the name dispatchers search for on the map.',
  ],
  [
    'Pair an Android phone',
    'Select Pair phone on the vehicle row and enter the six-digit code in Beacon.',
    'The code expires in five minutes. Grant the location permissions Beacon requests, then check that the vehicle shows as paired.',
  ],
  [
    'Start duty and follow the trip',
    'Start duty in Beacon. When the first fix arrives, select the vehicle on Live Map to follow it.',
    'Check the last fix time, inspect the route and compare speed, battery and GPS accuracy. End duty in Beacon when the trip is over.',
  ],
];
const questions = [
  [
    'Can the driver stop tracking?',
    'Yes. Drivers use Start duty and End duty in Beacon to control recording. Ending a session stops new fixes. Earlier positions can remain in route history.',
  ],
  [
    'What can I review after a trip?',
    'Select a vehicle to see its stored GPS points and time range. Accounts with report access can also see an approximate distance calculated between fixes.',
  ],
  [
    'Which phone should I use?',
    'Use an Android phone with GPS, a data connection and enough battery for the shift. Pair it with the vehicle before departure and keep it powered on during duty.',
  ],
  [
    'Do I need a GPS device?',
    'Beacon uses the GPS on an Android phone. The phone needs power, location permissions and an internet connection for live updates.',
  ],
  [
    'What happens when coverage drops?',
    'The phone saves positions locally and syncs them later. Check the last fix time before relying on a position.',
  ],
  [
    'Who can see my fleet?',
    'Your fleet account, its assigned administrator and the platform owner have access within their roles.',
  ],
  [
    'Can I replace a driver’s phone?',
    'Yes. Open Tracker Management, revoke the old phone and pair the replacement using a fresh code.',
  ],
  [
    'How do I add more vehicles?',
    'Check available licenses in your workspace. Contact your administrator when the allocation is full.',
  ],
];
export const routes = [
  'features',
  'how-it-works',
  'solutions',
  'pricing',
  'about',
  'faq',
  'contact',
] as const;
export type PublicRoute = (typeof routes)[number];
function Cards({ items }: { items: string[][] }) {
  return (
    <div className="story-grid">
      {items.map(([title, body], i) => {
        const Icon = icons[i % icons.length];
        return (
          <article className="feature-card" id={'feature-' + i} key={title}>
            <div className="feature-photo">
              <img loading="lazy" src={'/images/cards/' + photos[i] + '.jpg'} alt="" />
              <div className="story-icon">
                <Icon size={21} />
              </div>
            </div>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        );
      })}
    </div>
  );
}
function FAQ() {
  return (
    <div className="faq-list">
      {questions.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
function Actions() {
  return (
    <div className="hero-actions">
      <Link className="primary" href="/signup">
        Start tracking <ArrowRight size={17} />
      </Link>
      <Link className="quiet" href="#how-it-works">
        How it works
      </Link>
    </div>
  );
}
function Contact() {
  return (
    <div className="flex flex-wrap gap-3 mt-6">
      <a className="primary" href="mailto:abhipal85350@gmail.com?subject=GarunYaan%20fleet%20enquiry">
        abhipal85350@gmail.com
      </a>
      <a className="quiet" href="tel:+919870962636">
        +91 9870962636
      </a>
    </div>
  );
}
export function Marketing() {
  return (
    <PublicSite>
      <main id="top">
        <PhotoHero>
          <div className="eyebrow">GarunYaan · Fleet tracking</div>
          <h1>
            Your fleet, <br />
            in plain sight.
          </h1>
          <p>
            Turn your drivers’ Android phones into GPS trackers. Follow vehicles on one map, review
            routes and spot missed updates without installing a GPS box.
          </p>
          <Actions />
        </PhotoHero>
        <nav className="feature-links" aria-label="Explore tracking tools">
          <div className="wrap">
            {features.map(([label], i) => {
              const Icon = icons[i];
              return (
                <a key={label} href={'#feature-' + i}>
                  <Icon size={18} />
                  {label}
                </a>
              );
            })}
          </div>
        </nav>
        <section className="wrap story" id="features">
          <div className="eyebrow">Features</div>
          <h2>What you can see from the dispatch desk</h2>
          <Cards items={features} />
        </section>
        <section id="how-it-works" className="walkthrough">
          <div className="wrap story">
            <StorySlider items={steps} setup />
          </div>
        </section>
        <section className="wrap story" id="solutions">
          <StorySlider items={industries} />
        </section>
        <section className="walkthrough" id="demo">
          <div className="wrap story demo-tour">
            <div>
              <div className="eyebrow">Interactive demo</div>
              <h2>Read the map before you call the driver</h2>
              <p>
                Choose a vehicle in the sample fleet to switch routes and compare its speed and phone
                battery.
              </p>
              <dl>
                <div>
                  <dt>Moving or stationary?</dt>
                  <dd>
                    Speed describes the last location update. A vehicle at zero speed may simply be
                    waiting at a stop.
                  </dd>
                </div>
                <div>
                  <dt>Is the position current?</dt>
                  <dd>
                    Stale GPS means updates have stopped arriving. Awaiting GPS means the tracker has
                    yet to send its first position.
                  </dd>
                </div>
                <div>
                  <dt>How precise is the fix?</dt>
                  <dd>
                    Check GPS accuracy in metres. A lower number puts the vehicle within a smaller
                    estimated area.
                  </dd>
                </div>
              </dl>
            </div>
            <FleetDemo />
          </div>
        </section>
        <section className="wrap story" id="pricing">
          <div className="eyebrow">Pricing</div>
          <h2>Plan your vehicle licenses</h2>
          <p>
            Pricing depends on the number of vehicles and teams you manage. Choose the setup that
            matches your operation and ask for a quote.
          </p>
          <div className="story-grid">
            {[
              [
                'Fleet owner',
                'One team',
                'Register vehicles',
                'Pair driver phones',
                'View GPS and route history',
              ],
              [
                'Fleet administrator',
                'Multiple teams',
                'Create fleet accounts',
                'Allocate vehicle licenses',
                'Move trackers between fleets',
              ],
              [
                'Platform owner',
                'Multiple administrators',
                'Manage administrators',
                'Review fleet capacity',
                'Control workspace permissions',
              ],
            ].map(([title, scope, ...items]) => (
              <article key={title}>
                <small className="ink">{scope}</small>
                <h3 className="mt-2">{title}</h3>
                <ul className="my-5 space-y-2 text-sm">
                  {items.map((item) => (
                    <li key={item}>
                      <span className="ink me-2">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  className="quiet"
                  href={
                    'mailto:abhipal85350@gmail.com?subject=' +
                    encodeURIComponent('GarunYaan quote for ' + title)
                  }
                >
                  Request a quote <ArrowRight size={15} />
                </a>
              </article>
            ))}
          </div>
        </section>
        <section className="wrap story split-story" id="about">
          <img src="/images/fleet-hub.jpg" loading="lazy" alt="Fleet operations" />
          <div>
            <div className="eyebrow">About GarunYaan</div>
            <h2>One map for the dispatch team</h2>
            <p>
              Drivers start and end duty in Beacon. Dispatchers see location updates, battery levels and
              GPS accuracy in the web dashboard. When coverage drops, the phone saves positions and
              sends them once it reconnects.
            </p>
            <Link href="/privacy" className="quiet mt-5">
              How location data is handled
            </Link>
          </div>
        </section>
        <section className="wrap story" id="faq">
          <div className="eyebrow">FAQ</div>
          <h2>Common questions</h2>
          <FAQ />
        </section>
        <section className="wrap callout" id="contact">
          <div>
            <div className="eyebrow">Contact</div>
            <h2>Talk to us about your fleet</h2>
            <p className="mt-3 subtle">
              For setup, licensing or product questions, contact Abhishek Pal in Agra, India.
            </p>
            <Contact />
          </div>
          <Link href="/signup" className="quiet">
            Create an account <ArrowRight size={16} />
          </Link>
        </section>
      </main>
    </PublicSite>
  );
}
