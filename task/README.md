# API Demo

A small demo that calls GeoNames web services through PHP endpoints and shows the results on
the page.

## What it does

- Looks up a country code from coordinates.
- Fetches the timezone for a location.
- Lists a country's neighbouring countries.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, jQuery.
- **Backend:** PHP scripts in `libs/php/` (`getCountryCode.php`, `getGeoNamesTimezone.php`,
  `getNeighbours.php`) that call the GeoNames API.

## Running locally

Serve the repository root with PHP, for example `php -S localhost:8000`, and open
`http://localhost:8000/task/`. You need your own GeoNames username configured for the PHP scripts.
