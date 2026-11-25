import {Router} from 'express';
import { StoreEnum } from '../../common/enum/multer.enum';
import AS from './auth.service';
import { validation } from '../../common/middleware/validation';
import { signUpSchema } from './auth.validation';
import multerCloud from '../../common/middleware/multer.cloud';
const authRouter = Router();
authRouter.post("/signup",validation(signUpSchema),AS.signUp);
authRouter.post("/signin",AS.signIn);
authRouter.get("/profile",AS.profile);
authRouter.post("/test",multerCloud({store_type:StoreEnum.disk}).single("attachment"),AS.test)
export default authRouter;
