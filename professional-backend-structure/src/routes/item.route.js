import { Router } from "express";
import {
    createItem,
    updateItem,
    deleteItem,
    markUnavailable,
    getMyItems,
    getAllItems,
    getItemById,
    getRecommendations
} from "../controllers/item.controller.js";
import multer from 'multer';
import { tmpdir } from 'node:os';
import { unlink } from 'node:fs/promises';
const receivePhotos = multer({ dest: tmpdir() }).array('photos', 5);
function listingPhotos(req, res, next) {
    receivePhotos(req, res, error => {
        if (error) return res.status(400).json({ success: false, message: error.message });
        res.once('close', () => {
            for (const file of req.files ?? []) unlink(file.path).catch(() => {});
        });
        next();
    });
}
import { VerifyJWT, optionalVerifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Protected static subpaths (MUST be declared before parameterized /:itemId)
router.route("/my-items").get(VerifyJWT, getMyItems);
router.route("/recommendations").get(VerifyJWT, getRecommendations);
router.route("/").post(VerifyJWT, listingPhotos, createItem);

// Protected parameterized routes
router.route("/:itemId").patch(VerifyJWT, listingPhotos, updateItem);
router.route("/:itemId").delete(VerifyJWT, deleteItem);
router.route("/:itemId/availability").patch(VerifyJWT, markUnavailable);

// Public / optionally authenticated routes
router.route("/").get(optionalVerifyJWT, getAllItems);
router.route("/:itemId").get(optionalVerifyJWT, getItemById);

export default router;
