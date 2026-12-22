(() => {
  const roots = document.querySelectorAll("[data-noonchai-root]");
  if (!roots.length) return;

  const toastEl = document.getElementById("noonChaiToast");
  const toastBody = document.getElementById("noonChaiToastBody");
  let toastInstance = null;

  function showToast(msg) {
    if (!toastEl || !toastBody || !window.bootstrap) return;
    toastBody.textContent = msg;
    if (!toastInstance) {
      toastInstance = new window.bootstrap.Toast(toastEl, { delay: 2500 });
    }
    toastInstance.show();
  }

  function buildUpiLink(upiId, payee, amount) {
    const params = new URLSearchParams({
      pa: upiId,
      pn: payee,
      am: String(amount),
      cu: "INR",
      tn: "Buy Me a Noon Chai Cup",
    });
    return `upi://pay?${params.toString()}`;
  }

  async function loadVerifiedSupporters() {
    const containers = document.querySelectorAll('[data-role="supporters-list"]');
    try {
      const res = await fetch("/api/supporters");
      if (!res.ok) throw new Error("Failed to load supporters");
      const data = await res.json();
      const supporters = Array.isArray(data.supporters) ? data.supporters : [];

      containers.forEach((box) => {
        box.innerHTML = "";
        if (supporters.length === 0) {
          const empty = document.createElement("p");
          empty.className = "text-muted small mb-0";
          empty.textContent = "No verified supporters yet. Be the first to buy a cup!";
          box.appendChild(empty);
          return;
        }

        const list = document.createElement("div");
        list.className = "noonchai-supporter-grid";
        supporters.forEach((s) => {
          const item = document.createElement("div");
          item.className = "noonchai-supporter-item";

          const top = document.createElement("div");
          top.className = "d-flex justify-content-between align-items-center gap-2";

          const name = document.createElement("strong");
          name.textContent = s.name;

          const badge = document.createElement("span");
          badge.className = "noonchai-supporter-amt";
          badge.textContent = `\u20B9${s.amount}`;

          top.appendChild(name);
          top.appendChild(badge);
          item.appendChild(top);

          if (s.note) {
            const note = document.createElement("p");
            note.className = "small text-muted mb-0 mt-1";
            note.textContent = s.note;
            item.appendChild(note);
          }

          list.appendChild(item);
        });
        box.appendChild(list);
      });
    } catch (err) {
      containers.forEach((box) => {
        box.innerHTML = "";
        const p = document.createElement("p");
        p.className = "text-muted small mb-0";
        p.textContent = "Could not load supporters right now.";
        box.appendChild(p);
      });
    }
  }

  roots.forEach((root) => {
    const upiId = root.dataset.upiId;
    const payee = root.dataset.payee;
    const tierBtns = root.querySelectorAll(".noonchai-tier");
    const qrImg = root.querySelector('[data-role="qr-img"]');
    const amountText = root.querySelector('[data-role="amount-text"]');
    const payAmount = root.querySelector('[data-role="pay-amount"]');
    const upiLink = root.querySelector('[data-role="upi-link"]');
    const amountInput = root.querySelector('[data-role="amount-input"]');
    const copyBtn = root.querySelector('[data-role="copy-upi"]');
    const form = root.querySelector('[data-role="supporter-form"]');
    const feedback = root.querySelector('[data-role="form-feedback"]');
    const submitBtn = root.querySelector('[data-role="submit-btn"]');

    function setAmount(amount) {
      tierBtns.forEach((btn) => {
        const isActive = Number(btn.dataset.amount) === amount;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
      if (qrImg) qrImg.src = `/api/supporters/qr?amount=${encodeURIComponent(amount)}`;
      if (amountText) amountText.textContent = String(amount);
      if (payAmount) payAmount.textContent = String(amount);
      if (upiLink) upiLink.href = buildUpiLink(upiId, payee, amount);
      if (amountInput) amountInput.value = String(amount);
    }

    tierBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setAmount(Number(btn.dataset.amount));
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(upiId);
          } else {
            const temp = document.createElement("textarea");
            temp.value = upiId;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand("copy");
            document.body.removeChild(temp);
          }
          showToast(`UPI ID copied: ${upiId}`);
        } catch (err) {
          showToast(`Copy failed. UPI ID: ${upiId}`);
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const name = String(formData.get("name") || "").trim();
        const amount = Number(formData.get("amount"));
        const utr = String(formData.get("utr") || "").trim();
        const note = String(formData.get("note") || "").trim();

        if (!name) {
          feedback.className = "small mt-2 text-danger";
          feedback.textContent = "Please enter your name.";
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        feedback.className = "small mt-2 d-none";

        try {
          const res = await fetch("/api/supporters", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, amount, utr, note }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Could not submit entry.");
          }
          feedback.className = "small mt-2 text-success fw-semibold";
          feedback.textContent = data.message;
          form.reset();
          setAmount(amount);
          showToast("Submitted! Pending verification.");
        } catch (err) {
          feedback.className = "small mt-2 text-danger";
          feedback.textContent = err.message || "Something went wrong.";
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Supporter Entry";
        }
      });
    }
  });

  loadVerifiedSupporters();
})();
