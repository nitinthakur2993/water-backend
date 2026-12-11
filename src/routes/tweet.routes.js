import { Router } from "express";
import { verifyJWT } from "../middlewares/Auth.middleware.js";

import {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
} from "../controllers/tweet.controller.js";

const router = Router();
router.use(verifyJWT);

router.route("/createdTweet").post(verifyJWT, createTweet);

router.route("/user/:userId").get(verifyJWT, getUserTweets);

router.route("/:tweetId")
    .patch(verifyJWT, updateTweet)
    .delete(verifyJWT, deleteTweet);

export default router;