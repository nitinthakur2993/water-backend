import { v2 as cloudinary } from 'cloudinary'
import fs from "fs"
cloudinary.config({ 
  cloud_name: 'odmw2c4w', 
  api_key: '722164115663458', 
  api_secret: 'o2wg6pYQmLPo8Tehgnr-VruHV24'
});

const uploadOnCloudinary = async(localFilePath) => {
    try{
        if(!localFilePath) return null
        //upload the file on Cloudinary
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto",
            timeout: 120000
        })
        // file has been uploaded successfull
        // console.log("file is uploaded on cloudinary",
        //     response.url);
        fs.unlinkSync(localFilePath)
          return response;
    } catch(error) {
        fs.unlinkSync(localFilePath) // remove the locally saved temporary file as the upload operation got failed
        return null;
    }
}





export {uploadOnCloudinary}