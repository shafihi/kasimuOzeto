# Company Directory

A web app for browsing and maintaining a company's personnel, departments and locations.

## Features

- Search across personnel by name, email, job title, department and location.
- Add, edit and delete personnel, departments and locations.
- Responsive Bootstrap interface with toast notifications.

## Tech stack

- **Frontend:** HTML, CSS, JavaScript, jQuery, Bootstrap 5, Toastify.
- **Backend:** PHP scripts in `libs/php/` that use prepared statements against a MySQL database.
- **Data:** three related tables: `personnel`, `department` and `location`.

## Running locally

1. From the repository root, run `npm install`.
2. Create a MySQL database with the `personnel`, `department` and `location` tables.
3. Copy `libs/php/config.example.php` to `libs/php/config.php` and fill in your database
   credentials. `config.php` is git-ignored so credentials are never committed.
4. Serve the repository root with PHP, for example `php -S localhost:8000`, and open
   `http://localhost:8000/project2/`.
