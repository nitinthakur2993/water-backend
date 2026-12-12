import mongoose, { isValidObjectId } from "mongoose"
import {Comment} from "../models/comment.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import { Video } from "../models/video.model.js"
import { ConnectionPoolMonitoringEvent } from "mongodb"

const getVideoComments = asyncHandler(async (req, res) => {

    //TODO: get all comments for a video
    const {videoId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, " Invalid videoId");
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
   

    if(
        !Number.isSafeInteger(pageNumber) ||
        !Number.isSafeInteger(limitNumber) ||
        pageNumber < 1 ||
        limitNumber < 1 ||
        limitNumber > 100

    ) {
        throw new ApiError(400, " Invalid pagination values");
    }

    const video = await Video.exists({ _id: videoId });
    
    if(!video) {
        throw new ApiError(404, "video not found")
    }

    const commentAggregate = Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $sort: {
                createdAt: -1,
                _id: -1
            }
        },
        {
            $lookup: {
                from: "user",
                localField: "owner",
                foreignField: "_id",
                as: "ownerDetails"
            }
        },
        {
            $unwind: {
                path: "$ownerDetails",
                preserveNullAndEmptyArrays: true
            }
        },
        {
        $project: {
            content: 1,
            video: 1,
            createdAt: 1,
            updatedAt: 1,
            "ownerdDetails._id": 1,
            "ownerdDetails.username": 1,
            "ownerdDetails.fullName": 1,
            "ownerdDetails.avatar": 1,

        }
    }
    ]);
    
    const options = {
        page: pageNumber,
        limit: limitNumber
    };

    const comments = await Comment.aggregatePaginate(
        commentAggregate,
        options
    );

    return res
    .status(200)
    .json(
        new ApiResponse(
            201,
            comments,
            "Comments fetched successfully"

        )
    );

})
// TODO: add a comment to a video

const addComment = asyncHandler(async (req, res) => {

    const { videoId } = req.params;
    const { content } = req.body || {};

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid Video ID")

    }

    if(typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required");
    }

    const video = await Video.exists({ _id: videoId});
    
    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    const comment = await Comment.create({
        content: content.trim(),
        video: videoId,
        owner: req.user._id
    });

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            comment,
            "Comment added successfully"
        )
    );
    
    
})
 // TODO: update a comment

const updateComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;
    const { content } = req.body || {};

    if(typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Comment content is required");
    }

 

    const updatedComment = await Comment.findByIdAndUpdate(
        {
            _id: commentId,
            owner: req.user._id
        },

        {
            $set: {
                content: content.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if(!updatedComment) {

        const commentExists = await Comment.exists({
            _id: commentId
        });

        if(!commentExists) {
            throw new ApiError(404, "Comment not found");
        }

        throw new ApiError(
            403,
            "you are not authorized to update this comment"
        );
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            201,
            updatedComment,
            "Comment updated successfully"
        )
    );

})

const deleteComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;

    if(!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment ID");
    }

    const deletedComment = await Comment.findByIdAndDelete({
        _id: commentId,
        owner: req.user._id
    });

   
    if(!deletedComment) {
        const commentExists = await Comment.exists({
            _id: commentId
        });
    

    if(!commentExists) {
        throw new ApiError(404, "Comment not found")
    }

    throw new ApiError(
        403,
        "you are not authorized to delete this comment"
    );
}
    return res
    .status(200)
    .json(
        new ApiResponse(
            201,
            {},
            "Comment deleted successfully"
        )
    );

    // TODO: delete a comment
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }
