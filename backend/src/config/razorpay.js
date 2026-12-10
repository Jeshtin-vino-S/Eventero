const Razorpay = require('razorpay');

const isRazorpayConfigured = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  return Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
};

let razorpayInstance = null;
if (isRazorpayConfigured()) {
  razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

module.exports = {
  razorpayInstance,
  isRazorpayConfigured,
};
