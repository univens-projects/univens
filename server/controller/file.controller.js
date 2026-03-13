const { File, validateFile } = require('../model/file.model');
const { User, validateUser } = require('../model/user.model');
const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');
const s3Client = require('../config/s3.config');

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

module.exports.CreateFile = async (req, res, next) => {
  try {
    console.log("CreateFile Req Body:", JSON.stringify(req.body));
    const { lookingFor, description, status } = req.body;
    if (lookingFor) {
      console.log(`lookingFor value: [${lookingFor}], length: ${lookingFor.length}`);
    }

    const { error: validationError } = validateFile({ lookingFor, description, status });
    if (validationError) {
      console.log("Validation Error:", validationError.details[0].message);
      return res.status(400).json({ 
        message: validationError.details[0].message,
        details: validationError.details
      });
    }

    const filePaths = [];
    for (const file of req.files) {
      const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
      const uploadPath = `images/${timestamp}_${file.originalname}`;

      const parallelUploads3 = new Upload({
        client: s3Client,
        params: {
          Bucket: BUCKET_NAME,
          Key: uploadPath,
          Body: file.buffer,
          ContentType: file.mimetype,
        },
      });

      await parallelUploads3.done();
      
      const publicUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${uploadPath}`;
      filePaths.push(publicUrl);
    }

    const createdFile = await File.create({
      lookingFor,
      description,
      file: filePaths,
    });

    res.status(201).json({
      message: 'File created successfully',
      data: createdFile,
    });
  } catch (err) {
    res.status(500).json({
      message: 'An error occurred while processing the request',
      error: err.message,
    });
    next(err);
  }
}

module.exports.UpdateFile = async (req, res, next) => {
  try {
    const { lookingFor, description, oldFileUrl } = req.body;
    const { id } = req.params;

    const { error: validationError } = validateFile({ lookingFor, description });
    if (validationError) {
      return res.status(400).json({ message: validationError.details[0].message });
    }

    let fileDoc;
    const user = await User.findById(id);
    if (user) {
      fileDoc = await File.findById(user.fileId);
    } else {
      fileDoc = await File.findById(id);
    }

    if (!fileDoc) {
      return res.status(404).json({ message: 'File document not found' });
    }

    fileDoc.lookingFor = lookingFor;
    fileDoc.description = description;

    if (oldFileUrl || (req.files && req.files.length > 0)) {
      if (oldFileUrl) {
        const oldFilePath = oldFileUrl.split('.amazonaws.com/')[1];
        if (oldFilePath) {
          const deleteParams = {
            Bucket: BUCKET_NAME,
            Key: oldFilePath,
          };
          await s3Client.send(new DeleteObjectCommand(deleteParams));
        }

        fileDoc.file = fileDoc.file.filter(url => url !== oldFileUrl);
      }

      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
          const uploadPath = `images/${timestamp}_${file.originalname}`;

          const parallelUploads3 = new Upload({
            client: s3Client,
            params: {
              Bucket: BUCKET_NAME,
              Key: uploadPath,
              Body: file.buffer,
              ContentType: file.mimetype,
            },
          });

          await parallelUploads3.done();

          const publicUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${uploadPath}`;
          fileDoc.file.push(publicUrl);
        }
      }
    }

    await fileDoc.save();

    res.status(200).json({
      message: 'File updated successfully',
      data: fileDoc
    });

  } catch (err) {
    res.status(500).json({
      message: 'An error occurred while processing the request',
      error: err.message
    });
    next(err);
  }
}

module.exports.DeleteSupaFile = async (req, res, next) =>{
  try {
    const { id } = req.params;
    const { fileUrl } = req.body;

    let fileDoc;
    const user = await User.findById(id);
    if (user) {
      fileDoc = await File.findById(user.fileId);
    } else {
      fileDoc = await File.findById(id);
    }

    if (!fileDoc) {
      return res.status(404).json({ message: 'File document not found' });
    }

    fileDoc.file = fileDoc.file.filter(url => url !== fileUrl);
    await fileDoc.save();

    const filePath = fileUrl.split('.amazonaws.com/')[1];
    
    if (!filePath) {
      return res.status(400).json({
        message: 'Invalid file URL format',
      });
    }

    const deleteParams = {
      Bucket: BUCKET_NAME,
      Key: filePath,
    };
    await s3Client.send(new DeleteObjectCommand(deleteParams));

    res.status(200).json({
      message: 'File deleted successfully'
    });

  } catch (err) {
    res.status(500).json({
      message: 'An error occurred while processing the request', 
      error: err.message
    });
    next(err);
  }
}