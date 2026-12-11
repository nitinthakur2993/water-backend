import { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {

    const { content } = req.body;

    if(typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }

    const tweet = await Tweet.create({
        content: content.trim(),
        owner: req.user._id
    });

    return res
    .status(201)
    .json(
        new ApiResponse(201, tweet, "Tweet created successfully")
    );

    //TODO: create tweet
});

const getUserTweets = asyncHandler(async (req, res) => {

    const { userId } = req.params;
    
    if(!userId) {
        throw new ApiError(400, "Invalid UserId");

    }

    const user = await User.exists({_id: userId });

    if(!user){ 
        throw new ApiError(404, "user not Found")
    }

    const tweets = await Tweet.find({
        owner: userId
    }).populate("owner", "username fullName avatar")
    .sort({ createdAt: -1 });

    return res
    .status(200)
    .json(
        new ApiResponse(200, tweets, "Tweet fetched successfully")
    );
    // TODO: get user tweets
});

const updateTweet = asyncHandler(async (req, res) => {

    const { tweetId } = req.params;
    const { content } = req.body;

    if(!isValidObjectId(tweetId)) {
        throw new ApiError(404, "Invalid tweet ID");

    }

    if(typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Tweet content is required");

    }
    
    const undatedTweet = await Tweet.findOneAndUpdate(
        {
            _id: tweetId,
            owner: req.user._id
        },
        {
            $set: {
                content: content.trim()
            }
        },
        {
        returnDocument: "after",
        runValidators: true
        }
    );

    if(!updateTweet) {
        throw new ApiError(404, "Tweet not found or access denied");
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200,
            updateTweet,
            "Tweet updated successfully"
        )
    );
    
    //TODO: update tweet
});

const deleteTweet = asyncHandler(async (req, res) => {

    const {tweetId} = req.params;

    if(isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweet ID");
    }

    const tweet = Tweet.findOneAndDelete({
        _id: tweetId,
        owner: req.user._id
    });

    if(!tweet) {
        throw new ApiError(404, "Tweet not found or access denied");
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Tweet deleted successfully"
        )
    )
    //TODO: delete tweet
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}
