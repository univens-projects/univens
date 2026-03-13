const express = require('express');
const router = express.Router();
const { User } = require('../model/user.model');
const { generatePresignedUrl, extractKeyFromUrl } = require('../utils/s3Utils');

router.get("/",(req,res)=>{
  res.render('dashboard.ejs');
});

router.get("/read/:id",async (req,res)=>{
  try {
    const user = await User.findById(req.params.id).populate('fileId');

    if (!user) {
        return res.status(404).send('User not found');
    }

    // Generate Pre-signed URLs for S3 files if they exist
    if (user.fileId && user.fileId.file && user.fileId.file.length > 0) {
      const signedFiles = await Promise.all(
        user.fileId.file.map(async (fileUrl) => {
          const key = extractKeyFromUrl(fileUrl);
          if (key) {
            try {
              return await generatePresignedUrl(key);
            } catch (err) {
              console.error(`Error generating signed URL for ${key}:`, err);
              return fileUrl; // Fallback to original URL
            }
          }
          return fileUrl;
        })
      );
      user.fileId.file = signedFiles;
    }

    res.render('readFile.ejs', { user });
  } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).send('Internal Server Error');
  }
});

module.exports = router;