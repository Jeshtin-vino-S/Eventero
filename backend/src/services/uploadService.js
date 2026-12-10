const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

/**
 * Upload an image buffer to Cloudinary.
 */
const uploadEventBanner = async (file) => {
  if (!isCloudinaryConfigured()) {
    const err = new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
    err.statusCode = 500;
    throw err;
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'eventora/banners',
        resource_type: 'image',
        transformation: [{ width: 1400, height: 700, crop: 'limit', quality: 'auto' }],
      },
      (error, res) => {
        if (error) return reject(error);
        resolve(res);
      }
    );
    stream.end(file.buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    storage: 'cloudinary',
  };
};

module.exports = { uploadEventBanner };
