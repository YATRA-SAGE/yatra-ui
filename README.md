# Yatra Driver App — Frontend Documentation

A React + Vite mobile web app for bus drivers, providing live GPS tracking, trip management, status updates, and route information.

***

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router DOM v6 |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| Maps | Leaflet.js 1.9.4 (loaded via CDN) |
| Map Tiles | CartoDB Dark Matter (free, no API key) |
| Icons | Lucide React |
| Notifications | react-hot-toast |
| HTTP | Axios |

***

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

***

## Environment Variables

Create a `.env` file in the frontend root:

```env
VITE_API_URL=http://localhost:3000/api
```

***

## Project Structure

```
src/
├── apps/
│   └── driver/
│       ├── components/
│       │   ├── BottomNavigation.jsx     # Fixed bottom tab bar
│       │   ├── DraggableInfoSheet.jsx   # Slide-up info panel on map
│       │   └── DriverLayout.jsx         # Protected route wrapper
│       ├── contexts/
│       │   └── DriverContext.jsx        # Global driver state + API actions
│       ├── pages/
│       │   ├── SplashScreen.jsx         # App entry animation
│       │   ├── LoginScreen.jsx          # License ID login
│       │   ├── DashboardScreen.jsx      # Home + trip controls
│       │   ├── LiveTrackingScreen.jsx   # Map + route tracking
│       │   ├── StatusUpdateScreen.jsx   # Operational status picker
│       │   ├── NotificationsScreen.jsx  # Alerts feed
│       │   ├── ProfileScreen.jsx        # Driver profile
│       │   ├── EditProfileScreen.jsx    # Edit name/email/phone/avatar
│       │   ├── SecurityScreen.jsx       # Security settings
│       │   ├── DutyPreferencesScreen.jsx
│       │   └── SupportScreen.jsx
│       └── index.jsx                    # Route definitions
├── contexts/
│   └── ThemeContext.jsx                 # Dark/light mode toggle
├── lib/
│   ├── api.js                           # Axios instance + all API calls
│   └── utils.js                         # cn() Tailwind merge helper
└── main.jsx
```

***

## Routing

All driver routes are prefixed with `/driver/`. Public routes redirect to dashboard if already authenticated. Protected routes redirect to login if not authenticated.

| Path | Screen | Auth Required |
|---|---|---|
| `/` | SplashScreen | No |
| `/driver/login` | LoginScreen | No (redirects if logged in) |
| `/driver/dashboard` | DashboardScreen | Yes |
| `/driver/tracking` | LiveTrackingScreen | Yes |
| `/driver/status` | StatusUpdateScreen | Yes |
| `/driver/notifications` | NotificationsScreen | Yes |
| `/driver/profile` | ProfileScreen | Yes |
| `/driver/profile/edit` | EditProfileScreen | Yes |
| `/driver/profile/security` | SecurityScreen | Yes |
| `/driver/profile/preferences` | DutyPreferencesScreen | Yes |
| `/driver/profile/support` | SupportScreen | Yes |

Non-critical screens are **lazy-loaded** (`React.lazy`) for faster initial load.

***

## DriverContext

The central state store. Wrap your app in `<DriverProvider>` and consume with `useDriver()`.

### Available values

```js
const {
  driver,          // Full driver object (persisted in localStorage)
  isAuthenticated, // Boolean
  login,           // async (licenseId) → logs in, stores token
  logout,          // Clears state + localStorage
  startTrip,       // PATCH /buses/:id/trip-status → "Started"
  pauseTrip,       // PATCH /buses/:id/trip-status → "Paused"
  endTrip,         // PATCH /buses/:id/trip-status → "Ended"
  updateStatus,    // PATCH /buses/:id/status → custom status string
} = useDriver();
```

### Driver object shape

After login, `driver` contains:

```js
{
  // Personal
  id, name, email, phoneNo, avatar,
  licenseId, employeeId, depot,
  dutyStatus,   // "On-Duty" | "Off-Duty"
  rating,

  // Assigned bus (flattened)
  busID,        // bus _id
  busNumber,
  deviceID,
  busStatus,    // "Active" | "Inactive"
  tripStatus,   // "Not Started" | "Started" | "Paused" | "Ended"

  // Assigned route (flattened)
  routeID,      // route _id
  routeName,
  routeCode,
}
```

> **Note:** `driver.busID` is the bus's `_id` string (not a nested object) after login. Use `driver.routeID` to fetch the full route via `routeApi.getOne(routeID)`.

***

## Screens

### LoginScreen

- Single input: License ID
- Calls `login(licenseId)` from context
- On success → navigates to `/driver/dashboard`
- Shows inline error on failure

### DashboardScreen

- Displays assigned bus number and route name
- Trip control buttons: **Start Trip**, **Pause**, **Resume**, **End Trip**
- GPS update loop (every 5s) when trip is `Started`
- Quick status alerts: Report Delay, Mechanical Issue
- SOS panic button → `alertApi.triggerSOS()`
- Stats: current speed, passenger count placeholder, ETA

### LiveTrackingScreen

- Full-screen **Leaflet map** with CartoDB Dark Matter tiles (no API key required)
- Leaflet is loaded dynamically via CDN — no npm install needed
- Route polyline drawn from stop coordinates
  - Dashed grey line = full route ahead
  - Solid blue line = completed portion
- Animated 🚌 bus marker with pulsing glow — moves to `currentStop`
- Stop markers: 🟡 START, 🔴 END, blue = current, green = passed
- **Map centering logic:**

| Trip Status | Map centers on | Zoom |
|---|---|---|
| `Not Started` / `Idle` | First stop | 14 |
| `Started` | Current stop, pans on advance | 15 |
| `Paused` | Current stop, stays | 15 |
| Other | All stops fit in bounds | auto |

- Draggable bottom sheet shows: next stop, ETA, stop list with pass indicators
- Fallback zigzag coordinates if DB stops have no lat/lng

### StatusUpdateScreen

- Four status options: **On Time**, **Delayed**, **Breakdown**, **Off Duty**
- Calls `updateStatus(statusId)` → `PATCH /buses/:id/status`
- Active status highlighted with color + checkmark
- Loading spinner per button during API call
- Current status read from `driver?.busID?.status ?? driver?.status`

### NotificationsScreen

- Alerts feed from `alertApi.getAll()`
- SOS, delay, breakdown alert types with color coding

### ProfileScreen

- Displays driver name, depot, employee ID, avatar
- Avatar upload via `driverApi.updateImage(formData)`
- Links to Edit Profile, Security, Duty Preferences, Support
- Dark/light mode toggle (persisted in ThemeContext)
- Logout clears context and localStorage

***

## API Module (`lib/api.js`)

Axios instance with base URL from `VITE_API_URL`. Token is automatically attached from `localStorage` via a request interceptor.

### Available API groups

```js
import { routeApi, busApi, driverApi, trackingApi, alertApi } from '@/lib/api';

// Routes
routeApi.getAll()
routeApi.getOne(id)      // → { route: {...} }
routeApi.create(data)
routeApi.update(id, data)
routeApi.delete(id)

// Buses
busApi.getAll()
busApi.getOne(id)
busApi.update(id, data)
busApi.updateTripStatus(id, tripStatus)   // PATCH /buses/:id/trip-status
busApi.updateStatus(id, status)           // PATCH /buses/:id/status

// Drivers
driverApi.getProfile()
driverApi.updateProfile(data)
driverApi.updateImage(formData)           // multipart/form-data

// Tracking
trackingApi.updateGps({ busId, deviceId, latitude, longitude, speed })
trackingApi.getLocation(busId)

// Alerts
alertApi.triggerSOS({ busId, type, message, coordinates })
alertApi.getAll()
```

***

## Components

### BottomNavigation

Fixed bottom tab bar with 5 tabs: **Home**, **Tracking**, **Status**, **Alerts**, **Profile**. Uses Framer Motion for the active indicator slide animation. Active tab uses `text-driver-primary`.

### DraggableInfoSheet

Bottom sheet with drag-to-dismiss using Framer Motion's `drag="y"`. Used in `LiveTrackingScreen` to overlay stop info on the map. Has a pill handle indicator at top.

### DriverLayout

Thin wrapper component — renders `<Outlet />` (all protected pages) inside a `max-w-md mx-auto` container.

***

## Theming

CSS variables are defined in `tailwind.config.js` / `globals.css`:

| Variable | Usage |
|---|---|
| `--driver-primary` | Brand blue (`#1E3A8A`) — buttons, active states |
| `--background` | Page background |
| `--card` | Card surface |
| `--muted` | Secondary background |
| `--border` | Dividers and borders |
| `--foreground` | Primary text |
| `--muted-foreground` | Secondary text |

Dark mode is toggled via `ThemeContext` and stored as `data-theme` on `<html>`.

***

## Auth Flow

```
User opens app
  └─> SplashScreen (2s animation)
        └─> /driver/login
              └─> Enter License ID
                    └─> POST /api/driver-auth/login
                          ├─> Success → store token + driver in localStorage → /driver/dashboard
                          └─> Fail → show error inline

On any page refresh:
  └─> DriverContext reads localStorage("yatradriverauth")
        ├─> Found → restore session, stay on current route
        └─> Not found → redirect to /driver/login
```

***

## Key Implementation Notes

- **Leaflet is not in `package.json`** — it loads via `<script>` tag injected at runtime in `LiveTrackingScreen`. This avoids SSR issues and keeps the bundle lean.
- **No `localStorage` in maps/tracking** — Leaflet's sandbox environment blocks storage; all transient map state is in-memory refs (`useRef`).
- **`buildCoords()` always returns valid `[lat, lng]` pairs** — never `null`. If DB stops lack coordinates, a zigzag fallback is generated around Indore `[22.7196, 75.8577]`.
- **`routeApi.getOne(id)` returns `{ route: {...} }`** — always destructure as `res.data?.route ?? res.data` to handle both shapes.
- **Trip status values must match exactly** — backend enum is `Not Started | Started | Paused | Ended | On Time | Delayed`. Frontend checks against these strings directly.