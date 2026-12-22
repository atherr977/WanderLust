const path = require("path");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

const MONGO_URL = process.env.MONGO_URL;

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.log("Refusing to run init script in production without --force flag.");
  process.exit(1);
}

if (!MONGO_URL) {
  console.log("MONGO_URL is not set in .env");
  process.exit(1);
}

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("connected to DB");
}

const initDB = async () => {
  await main();

  let seedUser = await User.findOne({ username: "demo" });
  if (!seedUser) {
    const newUser = new User({
      email: "demo@wanderlust.local",
      username: "demo",
    });
    const seedPassword =
      process.env.SEED_PASSWORD || crypto.randomBytes(16).toString("hex");
    seedUser = await User.register(newUser, seedPassword);
    console.log("created seed user: demo");
  }

  await Listing.deleteMany({});
  const listings = initData.data.map((obj) => ({
    ...obj,
    owner: seedUser._id,
  }));
  await Listing.insertMany(listings);
  console.log("data was initialized");
  await mongoose.connection.close();
};

initDB().catch((err) => {
  console.log(err);
  process.exit(1);
});
