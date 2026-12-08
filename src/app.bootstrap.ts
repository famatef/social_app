import { NextFunction } from "connect";
import { Request, Response } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { AppError } from "./common/utils/globalErrorHandling";
import { GlobalErrorHandler } from "./common/utils/globalErrorHandling";
import authRouter from "./modules/auth/auth.controller";
import ConnectionDB from "./DB/connectionDB";
import redisService from "./DB/redis.connection";
import {pipeline} from "stream/promises"
import { S3Service } from "./common/service/s3.service";
import notificationService from "./common/service/notification.service";
import { pipe } from "zod";
import postRouter  from "./modules/posts/post.controller";
import commentRouter from "./modules/comments/comment.controller";
import { GraphQLObjectType,GraphQLSchema,GraphQLString } from "graphql";
import { createHandler } from "graphql-http";
const express = require("express");
const app = express();
const port =3000;
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit :20,
    message:{
        success:false,
        message:"Too many requests from this IP, please try again after 15 minutes"
    }
});

const bootstrap = async () => {
    app.use(express.json(),helmet(),cors(),limiter);
    await ConnectionDB();
    await redisService.connect();
    app.get("/", (req: Request, res:Response,next:NextFunction) => {
        res.status(200).json({ message: "hello on my app" });
    });
    app.post('/send-notification',async (req: Request, res: Response, next: NextFunction) => {
        await notificationService.sendNotification({token:req.body.token,data:{title:"hi hi hi",body:"hi hi hi"}})
    });
    app.use("/auth", authRouter);
    app.use("/posts", postRouter)
    app.use("/comments",commentRouter)
    app.delete("/upload",async (req:Request,res:Response,next:NextFunction)=>{
        const { keys } = req.body as { keys: string[] };
        const data = await new S3Service().deleteFiles(keys)
        res.status(200).json({data})
    })
    app.get("/upload/pre-signed/*path",async (req:Request,res:Response,next:NextFunction)=>{
        const {path} =req.params as {path:string[]}
        const key = path.join("/")
        const {download}=req.query as {download:string}
        const url = await new S3Service().getPreSignedUrl({key,download:download??undefined})
        res.status(200).json({url})

    })

    app.get("/upload",async (req:Request,res:Response,next:NextFunction)=>{
        const {folderName} = req.query as {folderName: string};
        const {Contents} = await new S3Service().getFiles(folderName);
        const data = Contents?.map((file)=>{
            return {key:file.Key}
        })
            
        res.status(200).json({data});
    });
    const schema =new GraphQLSchema({
        query: new GraphQLObjectType({
            name:"query",
            fields:{
                hello:{
                    type:GraphQLString,
                    resolve:()=>{
                        return "hello"
                    }
                }
            }
        })
    })
    app.use("/graphql", createHandler({ schema }));
    app.get("/upload/*path",async(req:Request,res:Response,next:NextFunction)=>{
        const {path} =req.params as {path:string[]}
        const key = path.join("/")
        const {download}=req.query
        const result = await new S3Service().getFile(key)
        const stream = result.Body as any
        res.setHeader("Content-Type", result.ContentType!);
        res.setHeader("cross-origin-resource-policy", "CROSS_ORIGIN")
        if(download&&download === "true"){
            res.setHeader("Content-Disposition", `attachment; filename="${path.pop()}"`);

        pipeline(stream,res)
    }});
    
   
    app.use("{/*demo}", (req: Request, res:Response,next:NextFunction) => {
     throw new AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404);
    });
    app.use(GlobalErrorHandler);
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
};
export default bootstrap;
