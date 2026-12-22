const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const wrapAsync = require("../utils/wrapAsync.js");
const Listing = require("../models/listing.js");
const { isLoggedIn, isOwner, validateListing } = require("../utils/middleware.js");

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

//Index Route
router.get("/", wrapAsync(async (req, res) => {
  let { search, category } = req.query;
  let query = {};

  if (search && search.trim()) {
    let regex = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [
      { title: regex },
      { location: regex },
      { country: regex },
    ];
  }

  let selectedCategory = "";
  if (category && Listing.CATEGORIES.includes(category)) {
    query.category = category;
    selectedCategory = category;
  }

  const allListings = await Listing.find(query).populate("reviews", "rating");
  res.render("listings/index.ejs", {
    allListings,
    search: search ? search.trim() : "",
    selectedCategory,
    categories: Listing.CATEGORIES,
  });
}));

//New Route(Keep this route above the show route
// because otherwise it will be treated as an id and will not work)
router.get("/new", isLoggedIn, (req, res) => {
  res.render("listings/new.ejs", { categories: Listing.CATEGORIES });
});

//Show Route
router.get(
  "/:id",
  wrapAsync(async (req, res) => {
    let { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      req.flash("error", "Listing you requested for does not exist!");
      return res.redirect("/listings");
    }
const listing = await Listing.findById(id)
  .populate({
    path: "reviews",
    populate: {
      path: "author",
    },
  })
  .populate("owner");    if (!listing) {
      req.flash("error", "Listing you requested for does not exist!");
      return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
  })
);

//Create Route
router.post(
  "/",
  isLoggedIn,//Here it help handling requets from hopscotch etc.
  validateListing,
  wrapAsync(async (req, res) => {
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    await newListing.save();
    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
  })
);
//Edit Route
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }
  res.render("listings/edit.ejs", { listing, categories: Listing.CATEGORIES });
}));

//Update Route
router.put("/:id", isLoggedIn, isOwner, validateListing, wrapAsync(async (req, res) => {
  let { id } = req.params;
  await Listing.findByIdAndUpdate(id, { ...req.body.listing });
  req.flash("success", "Listing Updated!");
  res.redirect(`/listings/${id}`);
}));



//Delete Route
router.delete("/:id", isLoggedIn, isOwner, wrapAsync(async (req, res) => {
  let { id } = req.params;
  let deletedListing = await Listing.findByIdAndDelete(id);
  console.log(deletedListing);
  req.flash("success", "Listing Deleted!");
  res.redirect("/listings");
}));

module.exports = router;