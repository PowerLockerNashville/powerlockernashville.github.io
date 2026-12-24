(() => {
  const config = window.POWER_LOCKER || {};
  const endpoint = (config.formEndpoint || "").trim();
  const contactEmail = (config.contactEmail || "").trim();
  const $ = (id) => document.getElementById(id);
  const form = $("form");
  const status = $("status");
  const submit = $("submit");
  const slots = [...document.querySelectorAll(".slot")];
  const isMachine = () => form.elements.topic.value === "Machine inquiry";

  function showSlot(type) {
    const match = slots.find((s) => s.dataset.type === type);
    slots.forEach((s) => s.setAttribute("aria-pressed", String(s === match)));
    $("display").textContent = match ? `${match.dataset.code}  ${type}` : "Pick a slot";
    // Drop a copy of the chosen product into the tray.
    $("tray").replaceChildren(...(match ? [match.querySelector("img, svg").cloneNode(true)] : []));
  }

  function setError(id, text) {
    $(`${id}-error`).textContent = text;
    $(id).toggleAttribute("aria-invalid", false);
    if (text) $(id).setAttribute("aria-invalid", "true");
  }

  function setStatus(text, kind = "") {
    status.textContent = text;
    status.className = `status ${kind}`;
  }

  // Asking for a machine needs an address and a way to reply; a product request doesn't.
  function updateTopic() {
    const machine = isMachine();
    document.querySelector("[data-for]").hidden = machine;
    $("request-title").textContent = machine ? "Where should we put it?" : "What should we stock?";
    $("product-intro").hidden = machine;
    $("machine-intro").hidden = !machine;
    $("product").required = !machine;
    $("location").required = machine;
    $("email").required = machine;
    $("location-label").textContent = machine ? "Where would the machine go?" : "Machine location";
    $("location-note").hidden = machine;
    $("email-note").textContent = machine ? "so we can reply" : "optional, if you’d like a reply";
    submit.textContent = machine ? "Send inquiry" : "Send request";
    ["product", "location", "email"].forEach((id) => setError(id, ""));
    setStatus("");
  }

  function setTopic(value) {
    form.elements.topic.value = value;
    updateTopic();
  }

  function validate() {
    const messages = {
      product: "Enter the product you want.",
      location: "Enter a building or address.",
      email: "Enter your email so we can reply."
    };
    let first = null;
    for (const id of ["product", "location", "email"]) {
      const input = $(id);
      let text = "";
      if (input.required && !input.value.trim()) text = messages[id];
      else if (id === "email" && !input.validity.valid) text = "Check the email address, like name@example.com.";
      setError(id, text);
      if (text && !first) first = input;
    }
    if (first) first.focus();
    return !first;
  }

  function collect() {
    const data = Object.fromEntries(new FormData(form));
    if (isMachine()) { delete data.product; delete data.type; }
    for (const key of Object.keys(data)) {
      data[key] = data[key].trim();
      if (!data[key]) delete data[key];
    }
    return data;
  }

  slots.forEach((slot) => slot.addEventListener("click", () => {
    setTopic("Product request");
    $("type").value = slot.dataset.type;
    showSlot(slot.dataset.type);
  }));
  document.querySelectorAll(".item").forEach((item) => item.addEventListener("click", () => {
    setTopic("Product request");
    $("product").value = item.dataset.product;
    $("type").value = item.dataset.type;
    showSlot(item.dataset.type);
    $("request").scrollIntoView();
    $("product").focus({ preventScroll: true });
  }));

  // Show ten products to start; a type filter or the button reveals the rest.
  const cards = [...document.querySelectorAll("#grid li")];
  const chips = [...document.querySelectorAll(".chip")];
  let expanded = false;
  function showProducts(type) {
    let shown = 0;
    cards.forEach((card) => {
      const match = !type || card.firstElementChild.dataset.type === type;
      card.hidden = !match || (!type && !expanded && shown >= 10);
      if (match) shown += 1;
    });
    chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.filter === type)));
    $("more").hidden = Boolean(type) || expanded;
  }
  chips.forEach((chip) => chip.addEventListener("click", () => showProducts(chip.dataset.filter)));
  $("more").addEventListener("click", () => {
    expanded = true;
    showProducts("");
    cards[10].firstElementChild.focus({ preventScroll: true });
  });
  showProducts("");

  $("type").addEventListener("change", (e) => showSlot(e.target.value));
  form.querySelectorAll("[name=topic]").forEach((r) => r.addEventListener("change", updateTopic));
  $("ask-machine").addEventListener("click", () => setTopic("Machine inquiry"));
  document.querySelectorAll('a[href="#request"]:not(#ask-machine)').forEach((a) =>
    a.addEventListener("click", () => setTopic("Product request")));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setStatus("");
    if (!validate()) return;
    const data = collect();
    const subject = `Power Locker: ${data.topic}`;

    if (!endpoint) {
      if (!contactEmail) {
        setStatus("Not sent. This form isn’t connected yet, so please check back soon.", "bad");
        return;
      }
      const body = Object.entries(data).filter(([k]) => k !== "_gotcha").map(([k, v]) => `${k}: ${v}`).join("\n");
      location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus(`Press send in your email app to finish. If nothing opened, email ${contactEmail}.`);
      return;
    }

    submit.disabled = true;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, _subject: subject })
      });
      if (!response.ok) throw new Error(`Form service returned ${response.status}`);
      const sent = isMachine() ? "Inquiry sent. We’ll reply by email." : "Request sent. Thanks for telling us.";
      form.reset();
      updateTopic();
      showSlot("");
      setStatus(sent, "good");
    } catch (error) {
      console.error(error);
      setStatus("That didn’t send. Your answers are still here, so check your connection and try again.", "bad");
    } finally {
      submit.disabled = false;
    }
  });

  // Fill in the athlete of the month from config.js; without a name the placeholder stays.
  const athlete = config.athlete || {};
  if (athlete.name) {
    const put = (id, text) => { $(id).textContent = text; $(id).hidden = !text; };
    put("athlete-name", athlete.name);
    put("athlete-meta", [athlete.sport, athlete.month].filter(Boolean).join(", "));
    put("athlete-blurb", athlete.blurb || "");
    put("athlete-pick", athlete.favorite ? `Go-to from the machine: ${athlete.favorite}` : "");
    if (athlete.photo) {
      const photo = new Image();
      photo.alt = athlete.name;
      photo.src = athlete.photo;
      $("athlete-photo").replaceChildren(photo);
    }
  }

  if (contactEmail) {
    const link = document.createElement("a");
    link.href = `mailto:${contactEmail}`;
    link.textContent = contactEmail;
    $("contact").append(link);
    $("contact").hidden = false;
  }
  updateTopic();
  showSlot($("type").value);
})();
