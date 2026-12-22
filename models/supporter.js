const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const supporterSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  amount: {
    type: Number,
    required: true,
    enum: [1, 35, 50],
  },
  utr: {
    type: String,
    trim: true,
    maxlength: 50,
    default: "",
  },
  note: {
    type: String,
    trim: true,
    maxlength: 200,
    default: "",
  },
  status: {
    type: String,
    enum: ["pending", "verified", "rejected"],
    default: "pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Supporter", supporterSchema);
