import {isValidObjectId} from "mongoose";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Subscription } from "../models/subscription.model.js";
import { User } from "../models/user.model.js";

const toggleSubscription = asyncHandler(async(req, res) =>
{
    const {channelId} = req.params
    const subscriberId = req.user._id

    if(subscriberId.equals(channelId)) {
        throw new ApiError(
            400,
            "You cannot subscribe to your own channel")
    }

    const channel = await User.exists({
        _id: channelId
    })

    if(!channel) {
        throw new ApiError(404, "Channel not found")
    }
    
    const existingSubscription = await Subscription.findOneAndDelete({
        subscriber: subscriberId,
        channel: channelId
    })

    if(existingSubscription) {
        return res
        .status(200)
        .json(
            new ApiResponse
            (200,
                { isSubscribed: false },
                "Channel unsubscribed successfully"
            )
        )
    }

    try {
        await Subscription.create({
            subscriber: subscriberId,
            channel: channelId
        })
    } catch(error) {
        if(error.code === 11000) {
            throw new ApiError(409, "Already subscribed")
        }

        throw error
    }

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
            {
                isSubscribed: true
            },
            "Channel subscribed successfully"
        )
    )
})

const getUserChannelSubscribers = asyncHandler(async(req, res) => {
    
    const { subscriberId } = req.params

    if(!isValidObjectId(subscriberId)) {
        throw new ApiError(400, "Invalid Channel ID")
    }

    const channel = await User.exists({
        _id: subscriberId
    })

    if(!channel) {
        throw new ApiError(400, "Channel not found")
    }

    const subscriptions = await Subscription.find({
        channel: subscriberId
    })

    .populate("subscriber", "username fullName avatar")
    .sort({ createdAt: -1 })
    .lean()

    const subscribers = subscriptions
    .map((subscription) => subscription.subscriber)
    .filter(Boolean)

    return res 
    .status(200) 
    .json(
        new ApiResponse(
            200,
            {
                totalSubscribers: subscribers.length,
                subscribers
            },
            "Channel subscriber fetched successfully"
        )
    )
})

const getSubscribedChannel = asyncHandler(async(req, res) => {
    const {subscriberId} = req.params

    if(!isValidObjectId(subscriberId)) {
        throw new ApiError(400, "Invalid subscriber ID")
    }

    const subscriber = await User.exists({
        _id: subscriberId
    })

    if(!subscriber) {
        throw new ApiError(404, "Subscriber not found")
    }

    const subscriptions = await Subscription.find({
        subscriber: subscriberId
    })

    .populate("channel", "username fullName avatar")
    .sort({ createdAt: -1 })
    .lean()

    const subscribedChannels = subscriptions
    .map((subscription) => subscription.channel)
    .filter(Boolean)

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {
                subscribedChannels: subscribedChannels.length,
                subscribedChannels
            },
            "Subscribed channels fetched successfully"
        )
    )
})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannel
}