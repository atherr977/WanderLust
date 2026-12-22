const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const Review = require("./review.js");

const CATEGORIES = [
  "Beach",
  "Mountains",
  "City",
  "Farm",
  "Lake",
  "Camping",
  "Heritage",
  "Other",
];

const listingSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  image: {
   type: String,
    default:"https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    set: (v) =>
      v === ""
        ? "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        : v,
  },
  price: Number,
  location: String,
  country: String,
  category: {
    type: String,
    enum: CATEGORIES,
    default: "Other",
  },

  reviews: [
  {
    type: Schema.Types.ObjectId,
    ref: "Review",
  },
],

owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
},
});
//Reviews and wishlist references are cleaned up when a listing is deleted
listingSchema.post("findOneAndDelete", async (listing) => {
  if (listing) {
    await Review.deleteMany({ _id: { $in: listing.reviews } });
    const User = mongoose.model("User");
    await User.updateMany(
      { wishlist: listing._id },
      { $pull: { wishlist: listing._id } }
    );
  }
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
module.exports.CATEGORIES = CATEGORIES;