# Gazetteer

A single-page mobile-first web app that shows information about any country, chosen from a
dropdown or by the user's current location, on an interactive map.

## Features

- Interactive Leaflet map with the selected country's border highlighted.
- Airport and city markers, clustered on the map.
- Information panels for country details, a 3-day weather forecast, a currency calculator,
  a Wikipedia summary and the latest news headlines.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, jQuery, Bootstrap 5, Leaflet (with MarkerCluster, Extra
  Markers and EasyButton plugins), Toastify.
- **Backend:** PHP scripts in `libs/php/` that call third-party APIs and return JSON, so API keys
  stay on the server.
- **Data and APIs:** GeoNames, WeatherAPI, AllRatesToday (with Frankfurter and Open Exchange
  Rates endpoints), Wikipedia, NewsAPI, NewsData, plus local GeoJSON border and airport files.

## Running locally

1. From the repository root, run `npm install` to install the front-end libraries.
2. Serve the repository root with PHP, for example `php -S localhost:8000`, and open
   `http://localhost:8000/project1/`.
3. Provide your own API credentials for the services above: copy `libs/php/config.example.php`
   to `libs/php/config.php` (not committed) and fill in the keys. Each key can alternatively be
   set as an environment variable of the same name.
