import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"


 //TODO: get all videos based on query, sort, pagination


const getAllVideos = asyncHandler(async (req, res) => {

    const {
        page = 1,
        limit = 10,
        query,
        sortBy = "createdAt",
        sortType = "desc",
        userId
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
        !Number.isSafeInteger(pageNumber) ||
        !Number.isSafeInteger(limitNumber) ||
        pageNumber < 1 ||
        limitNumber < 1 ||
        limitNumber > 100
    ) {
        throw new ApiError(400, "Invalid pagination");
    }

    const pipeline = [];

    // Step 1: Filter published videos
    const matchStage = {
        isPublished: true
    };

    // Step 2: Filter videos by owner
    if (userId) {

        if (!isValidObjectId(userId)) {
            throw new ApiError(400, "Invalid user ID");
        }

        matchStage.owner =
            new mongoose.Types.ObjectId(userId);
    }

    // Step 3: Search by title or description
    if (query) {

        if (typeof query !== "string" || query.length > 200) {
            throw new ApiError(400, "Invalid search query");
        }

        const search = query.trim()
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        matchStage.$or = [
            {
                title: {
                    $regex: search,
                    $options: "i"
                }
            },
            {
                description: {
                    $regex: search,
                    $options: "i"
                }
            }
        ];
    }

    pipeline.push({
        $match: matchStage
    });

    // Step 4: Sort videos
    const allowedSortFields = [
        "createdAt", "views", "duration", "title"
    ];

    if (!allowedSortFields.includes(sortBy)) {
        throw new ApiError(400, "Invalid sort field");
    }

    if (!["asc", "desc"].includes(sortType)) {
        throw new ApiError(400, "Invalid sort type");
    }

    const sortOrder = sortType === "asc" ? 1 : -1;

    pipeline.push({
        $sort: {
            [sortBy]: sortOrder,
            _id: sortOrder
        }
    });

    // Step 5: Paginate before expensive lookups
    pipeline.push("__PREPAGINATE__");

    // Step 6: Get owner details
    pipeline.push({
        $lookup: {
            from: "users",
            localField: "owner",
            foreignField: "_id",
            as: "owner",
            pipeline: [
                {
                    $project: {
                        username: 1,
                        fullName: 1,
                        avatar: 1
                    }
                }
            ]
        }
    });

    // Step 7: Convert owner array into object
    pipeline.push({
        $addFields: {
            owner: {
                $first: "$owner"
            }
        }
    });

    // Step 8: Pagination options
    const options = {
        page: pageNumber,
        limit: limitNumber
    };

    // Step 9: Execute aggregation with pagination
    const videos = await Video.aggregatePaginate(
        pipeline,
        options
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            videos,
            "Videos fetched successfully"
        )
    );
});

 //TODO: get video, upload to cloudinary, create video


const publishAVideo = asyncHandler(async (req, res) => {

    const { title, description } = req.body || {};

    if (
        typeof title !== "string" ||
        typeof description !== "string" ||
        !title.trim() ||
        !description.trim()
    ) {
        throw new ApiError(400, "All fields are required");
    }

    const videoFileLocalPath =
        req.files?.videoFile?.[0]?.path;

    const thumbnailLocalPath =
        req.files?.thumbnail?.[0]?.path;

    if (!videoFileLocalPath) {
        throw new ApiError(400, "Video file is required");
    }

    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail is required");
    }

    const videoFile = await uploadOnCloudinary(
        videoFileLocalPath,
        "video"
    );

    const thumbnail = await uploadOnCloudinary(
        thumbnailLocalPath,
        "image"
    );

    const videoUrl =
        videoFile?.secure_url || videoFile?.url;

    const thumbnailUrl =
        thumbnail?.secure_url || thumbnail?.url;

    // Debugging
    console.log("Video URL:", videoUrl);
    console.log("Thumbnail URL:", thumbnailUrl);
    console.log("Duration:", videoFile?.duration);

    if (!videoUrl) {
        throw new ApiError(500, "Video uploading failed");
    }

    if (!thumbnailUrl) {
        throw new ApiError(500, "Thumbnail uploading failed");
    }

    if (!Number.isFinite(videoFile?.duration)) {
        throw new ApiError(500, "Video duration not found");
    }

    const video = await Video.create({
        title: title.trim(),
        description: description.trim(),
        videoFile: videoUrl,
        thumbnail: thumbnailUrl,
        duration: videoFile.duration,
        owner: req.user._id,
        isPublished: true
    });

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                video,
                "Video published successfully"
            )
        );
});

    //TODO: get video by id

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video Id")
    }

    const video = await Video.findById(videoId)
    .populate("owner", "username fullname avatar")

    if(!video) { 
        throw new ApiError(404, "Video not found");
    }

    const isOwner = 
    video.owner?._id.toString() ===
    req.user?._id.toString();

    if(!video.isPublished && !isOwner) {
        throw new ApiError(404, "Video not found");
    }

    return res
    .status(200)
    .json(
        new ApiResponse(201,
            video,
            "Video fetched successfully"
        )
    );


})
//TODO: update video details like title, description, thumbnail

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const { title, description } = req.body;

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId")
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    if(video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403,
            "You are not autherized to update this video"
        );
    }


    if(title !== undefined) {
        if(typeof title !== "string" || !title.trim()) {
            throw new ApiError(400, "Invalid title");
        }

        video.title = title.trim();
    }

    if(description !== undefined) {
        if(
            typeof description !== "string" ||
            !description.trim()
        ){
            throw new ApiError(400, "Invalid description");
        }

        video.description = description.trim();
    }
    const thumbnailLocalPath = req.file?.path;

    if(thumbnailLocalPath){

        const thumbnail = await uploadOnCloudinary(
            thumbnailLocalPath
        );

        const thumbnailUrl = thumbnail?.secure_url || thumbnail?.url;

        if(!thumbnailUrl) {
            throw new ApiError(500, "Thumbnail upload failed");
        }

        video.thumbnail = thumbnailUrl;
    }
    
    await video.save();

    return res
    .status(200)
    .json(
        new ApiResponse(201, 
            updateVideo,
            "Video updated successfully"
        )
    )


})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!videoId) {
        throw new ApiError(400, "Invalid videoId")
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    if(video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(
            403,
            "You are not autherized to delete this video"
        );
    }
    
    await Video.findByIdAndDelete(videoId);

    return res
    .status(200)
    .json(
        new ApiResponse(201,
            {},
            "Video deleted successfully"
        )
    );

    //TODO: delete video
})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video Id")
    }

    const video = await Video.findById(videoId);

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    if(video.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Unautherized request")
    }

    video.isPublished = !video.isPublished;
    await video.save();

    return res
    .status(200)
    .json(
        new ApiResponse(200,
            { isPublished: video.isPublished },
            "Publish status updates successfully"
        )
    );
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}
