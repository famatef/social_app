import type { Request,Response,NextFunction } from "express";
import { AppError } from "../utils/globalErrorHandling";
import  jwt ,{type JwtPayload} from "jsonwebtoken";
import userRepo from "../../DB/repositories/user.repositories";


export const authentication = async (req: Request, res: Response, next: NextFunction) => {
    const {authorization} = req.headers;
    const[prefix,token] = authorization?.split(" ") as string[];
    if(!token){
        throw new AppError("Token not found",401);
    }
    switch(prefix){
        case"Basic":
            const data= Buffer.from(token,"base64").toString()
            const [email,password]= data.split(":");
            break;
        case"Bearer":
           const decoded= jwt.verify(token,"fam@123")as JwtPayload;
           if(!decoded){
             throw new AppError("Invalid payload",401);
           }
           const user = await userRepo.findOne({filter:{
            _id: decoded._id
           }, options: {}})
           if(!user){
             throw new AppError("user not found",401);
}
req.user=user;
req.decoded=decoded;
next();
break;
default:
    break
}
}
