const Joi = require("joi");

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

module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().required(),
        description: Joi.string().required(),
        location: Joi.string().required(),
        country: Joi.string().required(),
        price: Joi.number().required().min(0),
        image: Joi.string().allow("", null),
        category: Joi.string().valid(...CATEGORIES).required(),
    }).required(),
});

module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number().required().min(1).max(5),
    comment: Joi.string().required(),
  }).required(),
});

module.exports.supporterSchema = Joi.object({
  name: Joi.string().trim().min(1).max(80).required(),
  amount: Joi.number().valid(1, 35, 50).required(),
  utr: Joi.string().trim().max(50).allow("", null),
  note: Joi.string().trim().max(200).allow("", null),
});