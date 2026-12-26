(() => {
  const config = window.POWER_LOCKER || {};
  const endpoint = (config.formEndpoint || "").trim();
  const contactEmail = (config.contactEmail || "").trim();
  const $ = (id) => document.getElementById(id);

  if (contactEmail) {
    const link = document.createElement("a");
    link.href = `mailto:${contactEmail}`;
    link.textContent = contactEmail;
    $("contact").append(link);
    $("contact").hidden = false;
  }

  // Products page: search box and type filters work together.
  const grid = $("grid");
  if (grid) {
    const cards = [...grid.children].map((li) => ({ li, type: li.firstElementChild.dataset.type, text: [...li.querySelectorAll("strong, small")].map((e) => e.textContent).join(" ").toLowerCase() }));
    const chips = [...document.querySelectorAll(".chip")];
    let type = "";
    const show = () => {
      const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
      let count = 0;
      cards.forEach((c) => {
        c.li.hidden = Boolean(type && c.type !== type) || !words.every((w) => c.text.includes(w));
        if (!c.li.hidden) count += 1;
      });
      chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.filter === type)));
      $("count").textContent = `${count} ${count === 1 ? "product" : "products"}`;
      $("none").hidden = count > 0;
      $("ask-new").href = `request.html?product=${encodeURIComponent($("search").value.trim())}`;
    };
    chips.forEach((chip) => chip.addEventListener("click", () => { type = chip.dataset.filter; show(); }));
    $("search").addEventListener("input", show);
    show();
  }

  const form = $("form");
  if (!form) return;
  const status = $("status");
  const submit = $("submit");
  const isMachine = () => form.elements.topic.value === "Machine inquiry";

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

  form.querySelectorAll("[name=topic]").forEach((r) => r.addEventListener("change", updateTopic));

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
      setStatus(sent, "good");
    } catch (error) {
      console.error(error);
      setStatus("That didn’t send. Your answers are still here, so check your connection and try again.", "bad");
    } finally {
      submit.disabled = false;
    }
  });

  // Links from other pages can choose the topic and fill in the product.
  const params = new URLSearchParams(location.search);
  if (params.get("topic") === "machine") form.elements.topic.value = "Machine inquiry";
  if (params.get("product")) $("product").value = params.get("product").slice(0, 120);
  if ([...$("type").options].some((o) => o.value === params.get("type"))) $("type").value = params.get("type");
  updateTopic();
})();
