import { Router } from "express";
import AS from './comment.service'
import {validation} from '../../common/middleware/validation'
import * as CV from "./comment.validation"
import multerCloud from "../../common/middleware/multer.cloud"
import { StoreEnum } from "../../common/enum/multer.enum";
import {authentication} from "../../common/middleware/authentication"

const commentRouter = Router()
commentRouter.post("/", authentication, multerCloud({}).array("attachments",5), validation(CV.createCommentSchema), AS.createComment)
commentRouter.post("/:commentId/reply",authentication,multerCloud({}).array("attachments",5),validation(CV.createReplyCommentSchema),AS.createReplyComment)

export default commentRouter


