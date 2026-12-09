# Cass&Kait Create website

- `public/` – the website (every page, image, style and script).
- `netlify/functions/` – the private stats backend that fills the admin dashboard:
  - `track` records anonymous visits, time on site, cart adds and Gift Finder results.
  - `submission-created` counts every order and custom-idea form and keeps the latest ones.
  - `admin-stats` sends the numbers to the admin dashboard, only for cassidyrpk@gmail.com.
- `netlify.toml` tells Netlify to publish `public/` and run the functions.

Netlify rebuilds the site automatically whenever files in this repository change.
