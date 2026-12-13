import mongoose, { isValidObjectId } from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.model.js";

const createPlaylist = asyncHandler(async (req, res) => {
    const { name, description } = req.body || {} 

    if(
        typeof name !== "string" ||
        !name.trim() ||
        typeof description !== "string" ||
        !description.trim()
    ) {
        throw new ApiError(400, "Name and description are required")
    }

    const playlist = await Playlist.create({
        name: name.trim(),
        description: description.trim(),
        owner: req.user._id,
        video: []
    })

    return res
    .status(201)
    .json(
        new ApiResponse(
            201,
        playlist,
        "Playlist created successfully"
    )
)
})

const getUserPlaylists = asyncHandler(async ( req, res ) => {
    const {userId} = req.params

    if(!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid userId")
    }

    const playlists = await Playlist.find({
        owner: userId
    })
    .sort({ createdAt: -1 })
    .populate("owner", "username fullName avatar")

    return res
    .status(200)
    .json(
        new ApiResponse(
        201,
        playlists,
        "User playlists fetched successfully"
    )
)
})

const getPlaylistById = asyncHandler(async( req, res) => {
    const { playlistId } = req.params

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }

    const playlist = await Playlist.findById(playlistId)
    .populate(
        "videos",
        "title description thumbnail duration views"
    )
    .populate(
        "owner",
        "username fullName avatar"
    )

    if(!playlist) {
        throw new ApiError(404, "Playlist not found")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        201,
        playlist,
        "Playlist fetched successfully"
    )
)
})

const addVideoToPlaylist = asyncHandler(async(req, res) => {
    const { playlistId, videoId } = req.params

    if(
        !isValidObjectId(playlistId) ||
        !isValidObjectId(videoId)
    ) {
        throw new ApiError(400, "Invalid playlist or video ID")
    }

    const video = await Video.exists({ _id: videoId })

    if(!video) {
        throw new ApiError(404, "Video not found")
    }

    const playlist = await Playlist.findByIdAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $addToSet: {
                video: videoId
            }
        },
        {
            new: true
        }
    )

    if(!playlist) {
        throw new ApiError(404,
            "Playlist not found or unauthorized access"
        )
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        200,
        playlist,
        "Video is now in the playlist"
    )
)
})

const removeVideoFromPlaylist = asyncHandler(async(req, res) => {
    const {playlistId, videoId} = req.params

    if(
        !isValidObjectId(videoId) ||
        !isValidObjectId(playlistId)
    ) {
        throw new ApiError(400, "Invalid video and playlis ID")
    }

    const playlist = await Playlist.findByIdAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $pull: {
                video: videoId
            }
        },
        {
            new: true
        }
    )

    if(!playlist) {
        throw new ApiError(404, "Playlist not found")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        201,
        playlist,
        "Video removed from playlist successfully"
    )
)
})

const deletePlaylist = asyncHandler(async(req, res) => {
    const {playlistId} = req.params

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID") 
    }

    const playlist = await Playlist.findByIdAndDelete(
        {
            _id: playlistId,
            owner: req.user._id
        }
    )

    if(!playlist) {
        throw new ApiError(
            404,
            "Playlist not found or unauthorised access"
        )
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        200,
        {},
        "Playlist deleted successfully"
    )
)
})

const updatePlaylist = asyncHandler(async(req, res) => {
    const {playlistId} = req.params
    const {name, description} = req.body

    if(!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid playlist ID")
    }
    const updateFields = {}

    if(name !== undefined) {
        if(typeof name !== "string" || 
            !name.trim()
        ) {
            throw new ApiError(400, "Invalid playlist name")
        }

        updateFields.name = name.trim()
    }

    if(description !== undefined) {
    if(
        typeof description !== "string" || 
        !description.trim()
    ) {
        throw new ApiError(400, "Invalid playlist description")
    }

    updateFields.description = description.trim()
}

if(Object.keys(updateFields).length === 0) {
    throw new ApiError(400, "No fields provided to update")

}

    const playlist = await Playlist.findByIdAndUpdate(
        {
            _id: playlistId,
            owner: req.user._id
        },
        {
            $set: updateFields
        },
        {
            new: true,
            runValidators: true
        }
    )
    
    if(!playlist) {
        throw new ApiError(404, "Playlist not found or unauthorized access")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
        201,
        playlist,
        "Playlist updated successfully"
    )
)
})


export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}