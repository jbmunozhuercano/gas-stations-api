# Description

App to show the prices of the gas stations in Spain.
The data is obtained from https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/help.<br/>It uses **Next.js** and **React.js**.

## Demo

Check out the live demo: [https://gas-stations-api-hazel.vercel.app](https://gas-stations-api-hazel.vercel.app)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Testing

This project uses **Vitest** for testing with **React Testing Library** for component tests.

### Running Tests

```bash
npm test           # Run tests in watch mode
npm run test:ui    # Run tests with UI
npm run test:coverage # Run tests with coverage report
```

### Test Structure

- `app/utils/__tests__/` - Unit tests for utility functions
- `app/hooks/__tests__/` - Tests for custom hooks
- `app/components/*/__tests__/` - Component tests

### Writing Tests

- Tests are written in TypeScript
- Use `@testing-library/react` for component tests
- Mock external API calls with `vi.mock()`
- Use `@testing-library/jest-dom` for DOM assertions

## App Specifications

This application displays information about gas stations in Spain, including their location and fuel prices. The data is fetched from an external API and displayed on an interactive map.

### Features

- **Fetch Gas Stations**: Fetches gas station data from an external API.
- **Filter by Region**: Allows users to filter gas stations by autonomous community.
- **Filter by Geolocation**: Users can allow the app to access their device's location to find and display gas stations near them.
- **Filter by Municipality**: Allows users to filter gas stations by municipality.
- **Clear Filters**: Provides a button to clear all filters.
- **Interactive Map**: Gas stations are displayed as markers on a map using react-leaflet.
- **Map Centering & Zoom**: The map automatically centers and zooms to the user's GPS location when available.
- **Price Color Markers**: Gas station markers are colored according to their price for the selected fuel type:
  - **Green**: Price below average for the selected fuel type.
  - **Yellow**: Price equal to the average for the selected fuel type.
  - **Red**: Price above average for the selected fuel type.
  - **Gray**: Gas station is currently closed based on its opening hours.
- **Opening Hours Detection**: Parses the `Horario` field to determine if a station is open or closed based on Spain local time (Europe/Madrid). Handles midnight-crossing schedules (e.g. 06:00-02:00).
- **Fuel Type Selection**: Users can select the fuel type (Gasolina 95, Gasolina 98, Gasóleo A, Gasóleo Premium) and the price colors update accordingly.

### Components

- **Header**: Displays the title of the app and the date of the last update.
- **Select**: Dropdown component to select the community code.
- **InputField**: Input field component to enter the municipality.
- **ClearButton**: Button component to clear all selections.
- **StationCard**: Displays information about a single gas station.
- **Prefooter**: Component displayed before the main footer section.
- **Footer**: Bottom section component with additional information and links.
- **GasStationsMap**: Displays gas stations on a map with markers and popups using react-leaflet. Marker color reflects price compared to average for the selected fuel type, or gray if the station is closed.
- **LocationButton**: Button to trigger geolocation and center the map.
- **GasTypeSelector**: Dropdown to select the fuel type and update price colors on the map.

### Data Source

The app fetches directly from the ministry API in the browser (CORS is enabled):

- **Communities**: `GET /Listados/ComunidadesAutonomas/`
- **Stations by region**: `GET /EstacionesTerrestres/FiltroCCAA/{regionCode}`

The ministry only responds to Spanish IPs, so the data must be fetched from the client — a server-side proxy would be geo-blocked.

### Map Libraries

- **react-leaflet**: Used for rendering interactive maps in React.
- **leaflet**: Core mapping library for map rendering and marker management.

### Styling

The app uses CSS modules for styling. The main styles are defined in `app/page.module.css`.
