const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const wrapAsync = require("../utils/wrapAsync.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const { isLoggedIn } = require("../utils/middleware.js");

//Wishlist Index Route
router.get(
  "/",
  isLoggedIn,
  wrapAsync(async (req, res) => {
    const user = await User.findById(req.user._id).populate({
      path: "wishlist",
      populate: {
        path: "reviews",
        select: "rating",
      },
    });
    const wishlistListings = user
      ? user.wishlist.filter((item) => item !== null)
      : [];
    res.render("users/wishlist.ejs", { wishlistListings });
  })
);

//Toggle Wishlist Route
router.post(
  "/:listingId",
  isLoggedIn,
  wrapAsync(async (req, res) => {
    let { listingId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      req.flash("error", "Listing you requested for does not exist!");
      return res.redirect("/listings");
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      req.flash("error", "Listing you requested for does not exist!");
      return res.redirect("/listings");
    }

    const user = await User.findById(req.user._id);
    const alreadySaved = (user.wishlist || []).some((id) =>
      id.equals(listing._id)
    );

    if (alreadySaved) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { wishlist: listing._id },
      });
      req.flash("success", "Removed from wishlist!");
    } else {
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { wishlist: listing._id },
      });
      req.flash("success", "Added to wishlist!");
    }

    let redirectTo = req.body.redirectTo;
    if (
      typeof redirectTo === "string" &&
      redirectTo.startsWith("/") &&
      !redirectTo.startsWith("//")
    ) {
      return res.redirect(redirectTo);
    }
    res.redirect(`/listings/${listingId}`);
  })
);

module.exports = router;
