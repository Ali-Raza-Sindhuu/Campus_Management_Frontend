# cPanel static deployment

## Application layout

This frontend is a Vite-built React single-page application. It is not a Passenger/Node.js process and does not need a LiteSpeed `restart.txt` file. The deployable output is `dist/`.

The frontend source root is `Campus_Management_Frontend`. The backend is a separate application in `Campus_Management_Backend` and must remain deployed at the API URL configured below.

## Configure the API URL

`VITE_API_BASE_URL` is a build-time variable. It is compiled into the JavaScript bundle; changing a cPanel environment variable after the build does not change an already-built `dist/` directory.

Before building, set the production value in the server-only `.env.production` file or in the shell environment. Use the backend API origin and path, for example:

```dotenv
VITE_API_BASE_URL=https://api.example.com/api/v1
```

Do not put passwords, API keys, database credentials, or other secrets in `VITE_*` variables. Anything prefixed with `VITE_` is public in the browser bundle.

## Build and publish on cPanel

From the frontend root, run:

```sh
cd /home/CPANEL_USER/path/to/Campus_Management_Frontend
npm ci
npm run deploy:cpanel
```

Upload the contents of `dist/` to the cPanel domain's document root, commonly `public_html/`. Upload the contents, not the `dist` directory itself, so that `index.html` is at the document root. An alternative is to configure the domain's document root directly as the absolute `dist/` path, if the hosting plan supports that arrangement.

The build copies `public/.htaccess` into `dist/.htaccess`. It lets real assets load normally and sends unknown paths to `index.html`, which is required for React Router deep links such as `/admin` and `/admissions/apply`. Keep that file when uploading the build.

For a deployment where the build is produced locally, set the production API URL locally, run `npm run deploy:cpanel`, and upload the resulting `dist/` contents. Do not upload `.env` or `.env.production` files to the public document root.

## Verify the deployment

Check all of the following after uploading:

1. Open the site root and a deep link directly, such as `/admin/login`, in a new browser tab. A direct deep link must return the application rather than a LiteSpeed 404.
2. In browser developer tools, confirm API requests use the deployed backend URL, not `localhost`.
3. Confirm `https://api.example.com/api/v1/health` returns HTTP 200 from the backend and that the frontend has no CORS or mixed-content errors.
4. Hard-refresh or use a private window after deployment if the browser or CDN has cached old assets.

Static hosting has no application-process restart to verify. The evidence that the new frontend is active is the new asset filenames in `dist/` being served, the expected frontend behavior, and successful requests to the configured backend.
