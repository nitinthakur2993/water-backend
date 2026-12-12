import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/like.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import { Video } from "../models/video.model.js"
import { Comment } from "../models/comment.model.js"
import { Tweet } from "../models/tweet.model.js"

  //TODO: toggle like on video
const toggleVideoLike = asyncHandler(async (req, res) => {
    const {videoId} = req.params

    if(!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId");

    }
    const video = await Video.exists({ _id: videoId });

    if(!video) {
        throw new ApiError(404, "Video not found");
    }

    const existingLike = await Like.findOne({
        video: videoId,
        likedBy: req.user._id
    });

    if(existingLike) {

        await Like.findByIdAndDelete(existingLike._id);

        return res
        .status(200)
        .json(
            new ApiResponse(
                201,
                { isLiked: false },
                "Video unliked successfully"
            )
        );
    }

    const like = await Like.create({
        video: videoId,
        likedBy: req.user._id
    });

    return res
    .status(200)
    .json(
        new ApiResponse(
        201,
        { isLiked: true },
        "Video liked successfully"
        )
    ); 
  
})
    //TODO: toggle like on comment

const toggleCommentLike = asyncHandler(async (req, res) => {
    const {commentId} = req.params

    if(!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId");
    }

    const comment = await Comment.exists({
        _id: commentId
    });

    if(!comment) {
        throw new ApiError(404, "Comment not found");
    }

    const existingLike = await Like.findOne({
        comment: commentId,
        likedBy: req.user._id
    });

    if(existingLike) {
        await Like.findByIdAndDelete(existingLike._id);

        return res
        .status(200)
        .json(
            new ApiResponse(201,
                { isLiked: false },
                "Comment unliked successfully"
            )
        );
    }

    const like = await Like.create({
        comment: commentId,
        likedBy: req.user._id
    });

    return res
    .status(200)
    .json(
        new ApiResponse(201,
            { isLiked: true },
            "Comment liked Successfully"
        )
    );


});
    //TODO: toggle like on tweet

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params

    if(!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid TweetId");
    }

    const tweet = await Tweet.exists({
        _id: tweetId
    });

    if(!tweet) {
        throw new ApiError(404, "Tweet not Found");
    }

    const existingLike = await Like.exists({ _id: tweetId });
    
    if(existingLike) {
        await Like.findByIdAndDelete(existingLike._id);

        return res
        .status(200)
        .json(
            new ApiResponse(
                201,
                { isLiked: false },
                "Tweet unliked successfully"
            )
        );
    }

    await Like.create({
        tweet: tweetId,
        likedBy: req.user._id
    });

    return res
    .status(200)
    .json(
        new ApiResponse(201,
            { isLiked: true },
            "Tweet liked Successfully"
        )
    );

}
);
//TODO: get all liked videos
const getLikedVideos = asyncHandler(async (req, res) => {

    const likes = await Like.find({
        likedBy: req.user._id,
        video: { $ne: null }
    })
    .populate("video")
    .sort({ createdAt: -1});

    const likedVideos = likes
    .map(like => like.video)
    .filter(video => video !== null);
    
    return res
    .status(200)
    .json(
        new ApiResponse(201,
            likedVideos,
            "Liked videos fetched successfully"
        )
    );

    
});

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}