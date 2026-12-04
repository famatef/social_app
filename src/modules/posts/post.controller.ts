import {Router} from "express"
import PS from "./post.service"
import * as PV from "./post.validation"
import {validation} from "../../common/middleware/validation"
import multerCloud from "../../common/middleware/multer.cloud"
import {StoreEnum} from "../../common/enum/multer.enum"
import {authentication} from "../../common/middleware/authentication"



const postRouter = Router()

postRouter.post("/",authentication,multerCloud({}).array("attachments",5),validation(PV.createPostSchema),PS.createPost)
postRouter.patch("/update/:postId",authentication,multerCloud({}).array("attachments",5),validation(PV.updatePostSchema),PS.updatePost)
postRouter.patch("/:postId",authentication,PS.likePost)
postRouter.get("/",authentication,PS.getPosts)
 export default postRouter