import { type NextFunction, type Request, type Response } from "express"
import { Types, type HydratedDocument } from "mongoose"
import { AppError } from "../../common/utils/globalErrorHandling"
import { S3Service } from "../../common/service/s3.service"
import userRepository from "../../DB/repositories/user.repositories"
import { successResponse } from "../../common/utils/success.response"
import { randomUUID } from "node:crypto"

import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum"
import fi from "zod/v4/locales/fi.js"
import { postAvailability } from "../../common/utils/post.avaliability"
import type { UpdateQuery } from "mongoose"
import type { IPost } from "../../DB/models/post.model"
import { UserRepository}  from "../../DB/repositories/user.repositories"
import { CommentRepository } from "../../DB/repositories/comment.repository"
import { throws } from "node:assert"
import { RedisService } from "../../DB/redis.connection"
import { date } from "zod"
import postRepository from "../../DB/repositories/post.repository"

import notificationService from "../../common/service/notification.service"


  

class CommentService {
    private readonly _userRepo = new  UserRepository()
    private readonly _commentRepo = new CommentRepository()
    private readonly _postRepo  = postRepository
    private readonly s3Service = new S3Service()
    private readonly _redisService = new RedisService()
    constructor() {
    }

  createComment = successResponse(async (req: Request, res: Response, _next: NextFunction) => {
        const { content, tags,postId} = req.body
        const userId = (req.user as unknown as { _id?: Types.ObjectId } | undefined)?._id
        if (!userId) throw new AppError("Unauthorized", 401)
       
       const post = await this._postRepo.findOne({
        filter:{
            _id: new Types.ObjectId(postId),
            $or:[...postAvailability(req)],
            allowComment:AllowEnum.allow
        },
        options: {}
       })
       if (!post) throw new AppError("Post not found or comments are disabled", 404)

       let mentions =[]
       let fcmTokens: string[] = []
       
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: { _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) } },
                options: {}
            })
            if (users.length !== tags.length){
                throw new AppError("Invalid tags", 400)
            
        }
        for (const user of users) {
            if(userId.toString() === user._id.toString()){
                throw new AppError("You can't mention yourself", 400)
            }
            mentions.push(user._id)
        }
        }

        const folderId = randomUUID()
        const uploadedKeys = req.files?.length
            ? await this.s3Service.uploadFiles({
                files: req.files as Express.Multer.File[],
                path: `users/${userId.toString()}/posts/${folderId}`
            })as string[]
            : []
        const comment = await this._commentRepo.create({
            content,
            postId: post!._id,
            folderId,
            tags:mentions,
            attatchments:uploadedKeys,
            createdBy:userId,
        })
        if(!comment){
            await this.s3Service.deleteFiles(uploadedKeys)
            throw new AppError("Comment not created", 400)
        }
        if (fcmTokens.length){
            await Promise.all(fcmTokens.map((token) =>
                notificationService.sendNotification({
                    token,
                    data:{
                        title:"New comment",
                        body:"new mention"
                    }
                })
            ))
        }

        return {
            data: comment,
            statusCode: 201
        }
    })
  createReplyComment = successResponse(
    async (req: Request, res: Response, _next: NextFunction) => {
        const { content, tags } = req.body
        const { commentId } = req.params as { commentId: string }

        const comment = await this._commentRepo.findOne({
            filter: {
                _id: new Types.ObjectId(commentId),
            },
            options: {},
        })

        if (!comment) {
            throw new AppError("Comment not found", 404)
        }

            const userId = (req.user as unknown as { _id?: Types.ObjectId } | undefined)?._id
            if (!userId) throw new AppError("Unauthorized", 401)

        const uploadedKeys = req.files?.length
            ? await this.s3Service.uploadFiles({
                files: req.files as Express.Multer.File[],
                path: `users/${userId.toString()}/posts/${comment.folderId}`
            }) as string[]
            : []

        const replyData = {
            content,
            postId: comment.postId,
            folderId: comment.folderId,
            tags: tags ?? [],
            createdBy: userId,
            attatchments: uploadedKeys,
            commentId: comment._id,
        }

        const reply = await this._commentRepo.create(replyData)

            if (!reply) {
                await this.s3Service.deleteFiles(uploadedKeys)
                throw new AppError("Reply not created", 400)
            }

            return {
                data: reply,
                statusCode: 201,
            }
    }
  )
}

export default new CommentService()

    
