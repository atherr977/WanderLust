const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const mongoose = require("mongoose");
const QRCode = require("qrcode");
const wrapAsync = require("../utils/wrapAsync.js");
const Supporter = require("../models/supporter.js");
const { supporterSchema } = require("../schema.js");

const UPI_ID = "atherr977-1@okicici";
const PAYEE_NAME = "Athar Ashraf";
const ALLOWED_AMOUNTS = [1, 35, 50];

function buildUpiUrl(amount) {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: PAYEE_NAME,
    am: String(amount),
    cu: "INR",
    tn: "Buy Me a Noon Chai Cup",
  });
  return `upi://pay?${params.toString()}`;
}

function isValidAdminSecret(candidate) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || typeof candidate !== "string" || !candidate) {
    return false;
  }
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function requireAdmin(req, res, next) {
  const headerSecret = req.get("x-admin-secret");
  if ((req.session && req.session.isAdmin) || isValidAdminSecret(headerSecret)) {
    return next();
  }
  if (req.path.startsWith("/api/")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.flash("error", "Please enter the admin secret to continue.");
  return res.redirect("/admin/supporters");
}

// Dynamic QR code SVG for selected UPI amount
router.get(
  "/api/supporters/qr",
  wrapAsync(async (req, res) => {
    const parsed = Number(req.query.amount);
    const amount = ALLOWED_AMOUNTS.includes(parsed) ? parsed : 35;
    const upiUrl = buildUpiUrl(amount);
    const svg = await QRCode.toString(upiUrl, {
      type: "svg",
      width: 240,
      margin: 1,
      color: {
        dark: "#1f1f1f",
        light: "#ffffff",
      },
    });
    res.set("Content-Type", "image/svg+xml");
    res.set("Cache-Control", "public, max-age=3600");
    res.send(svg);
  })
);

// Public list of verified supporters only (never returns pending/rejected or UTR)
router.get(
  "/api/supporters",
  wrapAsync(async (req, res) => {
    const supporters = await Supporter.find({ status: "verified" })
      .select("name amount note createdAt -_id")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ supporters });
  })
);

// Submit supporter entry (always saved as pending)
router.post(
  "/api/supporters",
  wrapAsync(async (req, res) => {
    const payload = {
      name: req.body.name,
      amount: Number(req.body.amount),
      utr: req.body.utr || "",
      note: req.body.note || "",
    };

    const { error, value } = supporterSchema.validate(payload);
    if (error) {
      const errMsg = error.details.map((el) => el.message).join(", ");
      return res.status(400).json({ error: errMsg });
    }

    const supporter = new Supporter({
      name: value.name,
      amount: value.amount,
      utr: value.utr || "",
      note: value.note || "",
      status: "pending",
    });

    await supporter.save();
    res.status(201).json({
      message:
        "Thank you! Your entry is saved as pending and will appear publicly once verified against UPI records.",
      supporter: {
        id: supporter._id,
        name: supporter.name,
        amount: supporter.amount,
        status: supporter.status,
        createdAt: supporter.createdAt,
      },
    });
  })
);

// Admin login
router.post("/admin/supporters/login", (req, res) => {
  const { secret } = req.body;
  if (!isValidAdminSecret(secret)) {
    req.flash("error", "Invalid admin secret.");
    return res.redirect("/admin/supporters");
  }
  req.session.isAdmin = true;
  req.flash("success", "Signed in to supporter verification.");
  res.redirect("/admin/supporters");
});

// Admin logout
router.post("/admin/supporters/logout", (req, res) => {
  if (req.session) {
    delete req.session.isAdmin;
  }
  req.flash("success", "Signed out of admin view.");
  res.redirect("/admin/supporters");
});

// Admin page to verify or reject supporters
router.get(
  "/admin/supporters",
  wrapAsync(async (req, res) => {
    const isAdmin = Boolean(req.session && req.session.isAdmin);
    if (!isAdmin) {
      return res.render("admin/supporters.ejs", {
        isAdmin: false,
        supporters: [],
        hideSupportWidget: true,
      });
    }
    const supporters = await Supporter.find({}).sort({ createdAt: -1 });
    res.render("admin/supporters.ejs", {
      isAdmin: true,
      supporters,
      hideSupportWidget: true,
    });
  })
);

// Admin API to verify or reject a supporter submission
router.patch(
  "/api/supporters/:id/status",
  requireAdmin,
  wrapAsync(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const wantsJson =
      req.get("accept") && req.get("accept").includes("application/json");

    if (!mongoose.Types.ObjectId.isValid(id)) {
      if (wantsJson) return res.status(400).json({ error: "Invalid supporter ID" });
      req.flash("error", "Invalid supporter ID.");
      return res.redirect("/admin/supporters");
    }

    if (!["verified", "rejected", "pending"].includes(status)) {
      if (wantsJson) return res.status(400).json({ error: "Invalid status" });
      req.flash("error", "Invalid status.");
      return res.redirect("/admin/supporters");
    }

    const supporter = await Supporter.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );
    if (!supporter) {
      if (wantsJson) return res.status(404).json({ error: "Supporter not found" });
      req.flash("error", "Supporter not found.");
      return res.redirect("/admin/supporters");
    }

    if (wantsJson) {
      return res.json({ supporter });
    }
    req.flash("success", `Marked ${supporter.name} as ${status}.`);
    res.redirect("/admin/supporters");
  })
);

module.exports = router;
