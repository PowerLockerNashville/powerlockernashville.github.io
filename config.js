// Site settings. These values are visible to anyone who visits the site.
window.POWER_LOCKER = {
  // Where form requests are sent. Paste a form address from a service such as
  // Formspree, e.g. "https://formspree.io/f/abcdwxyz".
  formEndpoint: "",

  // Optional public business email. It is shown in the footer. If formEndpoint
  // is empty, the form opens an email draft to this address instead.
  contactEmail: "",

  // Athlete of the month. Leave name empty to show the "coming soon" version.
  // Get the athlete's OK first, and a parent's if they are under 18.
  athlete: {
    name: "",
    sport: "",
    month: "",
    blurb: "",
    favorite: "",
    photo: "" // e.g. "img/athlete.jpg"
  }
};
