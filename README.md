# Power Locker Nashville

Website for Power Locker, a vending business in Nashville, Tennessee. It is plain HTML, CSS and JavaScript with no build step, so GitHub Pages can serve it directly.

## Receive form requests

GitHub Pages cannot process forms itself, so requests go through a form service.

1. Create a form at [Formspree](https://formspree.io) using the email where you want requests to arrive.
2. Copy the form address, which looks like `https://formspree.io/f/abcdwxyz`.
3. Paste it into `formEndpoint` in `config.js` and commit the change.
4. Send a test request from the live site.

Until this is done, the form tells visitors that their request was not sent. You can also set `contactEmail` in `config.js`. It appears publicly in the footer, and the form uses it to open an email draft if there is no `formEndpoint`.

## Update the athlete of the month

Fill in `athlete` in `config.js` and add their photo to `img/`. Leave `name` empty to show the "coming soon" version. Get permission from the athlete first, and from a parent if they are under 18.

## Edit the site

- `index.html`: all wording and products (each product is one line in the menu section, with its photo in `img/`)
- `styles.css`: colors and layout
- `config.js`: form address and contact email

If you rename a product type, change it in both the machine slot (`data-type`) and the form's Type list.

## Publish

In the repository, open **Settings > Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
